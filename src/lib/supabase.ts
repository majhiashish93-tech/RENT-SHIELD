import { createClient, type SupabaseClient } from '@supabase/supabase-js';
import type { UserRole, UserProfile } from '../types';

const rawUrl = import.meta.env.VITE_SUPABASE_URL || '';
const rawAnonKey = import.meta.env.VITE_SUPABASE_ANON_KEY || '';

// Validate whether real credentials have been provided
export const isSupabaseConfigured: boolean = Boolean(
  rawUrl &&
  rawAnonKey &&
  rawUrl.startsWith('https://') &&
  !rawUrl.includes('your-project-id.supabase.co') &&
  !rawAnonKey.includes('eyJhbGciOiJIUzI1NiIsInR5cCI6IkpXVCJ9...')
);

// Fallback URL and anon key to prevent createClient crashes if unconfigured
const supabaseUrl = isSupabaseConfigured ? rawUrl : 'https://placeholder.supabase.co';
const supabaseAnonKey = isSupabaseConfigured ? rawAnonKey : 'eyJhbGciOiJIUzI1NiIsInR5cCI6IkpXVCJ9.dummy';

// Prevent duplicate GoTrueClient instances during Vite HMR / Fast Refresh
declare global {
  // eslint-disable-next-line no-var
  var __rentshield_supabase: SupabaseClient | undefined;
}

export const supabase: SupabaseClient =
  globalThis.__rentshield_supabase ||
  createClient(supabaseUrl, supabaseAnonKey, {
    auth: {
      autoRefreshToken: true,
      persistSession: true,
      detectSessionInUrl: true,
    },
  });

if (import.meta.env.DEV) {
  globalThis.__rentshield_supabase = supabase;
}

/**
 * Validates password strength according to security best practices:
 * - Minimum 8 characters
 * - At least one uppercase letter (A-Z)
 * - At least one lowercase letter (a-z)
 * - At least one numeric digit (0-9)
 * - At least one special character (!@#$%^&* etc.)
 */
export interface PasswordValidationResult {
  score: number; // 0 to 4
  label: 'Very Weak' | 'Weak' | 'Fair' | 'Good' | 'Strong';
  hasMinLength: boolean;
  hasUppercase: boolean;
  hasLowercase: boolean;
  hasNumber: boolean;
  hasSpecialChar: boolean;
  isValid: boolean;
  errors: string[];
}

export function validatePasswordStrength(password: string): PasswordValidationResult {
  const hasMinLength = password.length >= 8;
  const hasUppercase = /[A-Z]/.test(password);
  const hasLowercase = /[a-z]/.test(password);
  const hasNumber = /[0-9]/.test(password);
  const hasSpecialChar = /[!@#$%^&*(),.?":{}|<>_\-+=[\]\\/`~]/.test(password);

  let score = 0;
  if (hasMinLength) score += 1;
  if (hasUppercase && hasLowercase) score += 1;
  if (hasNumber) score += 1;
  if (hasSpecialChar) score += 1;

  const errors: string[] = [];
  if (!hasMinLength) errors.push('At least 8 characters long');
  if (!hasUppercase) errors.push('At least 1 uppercase letter (A-Z)');
  if (!hasLowercase) errors.push('At least 1 lowercase letter (a-z)');
  if (!hasNumber) errors.push('At least 1 numeric digit (0-9)');
  if (!hasSpecialChar) errors.push('At least 1 special character (!@#$...)');

  let label: PasswordValidationResult['label'] = 'Very Weak';
  if (score === 1) label = 'Weak';
  else if (score === 2) label = 'Fair';
  else if (score === 3) label = 'Good';
  else if (score === 4) label = 'Strong';

  return {
    score,
    label,
    hasMinLength,
    hasUppercase,
    hasLowercase,
    hasNumber,
    hasSpecialChar,
    isValid: score >= 3 && hasMinLength,
    errors,
  };
}

/**
 * Normalizes Supabase auth errors into friendly human-readable strings
 */
export function formatAuthError(error: unknown): string {
  if (!error) return 'An unexpected error occurred. Please try again.';
  
  const msg = typeof error === 'object' && error !== null && 'message' in error 
    ? String((error as { message: unknown }).message) 
    : String(error);

  if (msg.includes('Invalid login credentials')) {
    return 'Invalid email or password. Please verify your credentials and try again.';
  }
  if (msg.includes('Email not confirmed')) {
    return 'Your email address is not verified yet. Please check your inbox for the confirmation email.';
  }
  if (msg.includes('User already registered')) {
    return 'An account with this email address already exists. Please sign in instead.';
  }
  if (msg.includes('Password should be at least')) {
    return 'Password is too short. It must be at least 8 characters.';
  }
  if (
    msg.toLowerCase().includes('rate limit') || 
    msg.toLowerCase().includes('too many') || 
    msg.includes('over_request_rate_limit') ||
    msg.includes('over_email_send_rate_limit')
  ) {
    return 'Too many attempts. Supabase has a temporary rate limit (resets in 60-120 seconds). For local development, turn off "Confirm email" in Supabase -> Authentication -> Providers -> Email.';
  }
  if (msg.includes('Failed to fetch') || msg.includes('NetworkError')) {
    return 'Unable to reach the authentication server. Please check your internet connection.';
  }

  return msg;
}

/**
 * Fetches the user profile from public.profiles
 */
export async function fetchUserProfile(userId: string): Promise<UserProfile | null> {
  if (!isSupabaseConfigured) return null;
  try {
    const { data, error } = await supabase
      .from('profiles')
      .select('*')
      .eq('id', userId)
      .single();

    if (error) {
      console.warn('Error fetching profile from public.profiles:', error.message);
      return null;
    }
    return data as UserProfile;
  } catch (err) {
    console.error('Exception fetching profile:', err);
    return null;
  }
}

/**
 * Fallback to ensure profile row exists if trigger didn't run or had a latency
 */
export async function ensureUserProfile(
  userId: string,
  email: string,
  fullName: string,
  role: UserRole
): Promise<UserProfile | null> {
  if (!isSupabaseConfigured) return null;
  try {
    const { data, error } = await supabase
      .from('profiles')
      .upsert(
        {
          id: userId,
          email,
          full_name: fullName,
          role,
          updated_at: new Date().toISOString(),
        },
        { onConflict: 'id' }
      )
      .select()
      .single();

    if (error) {
      console.warn('Error creating/updating profile fallback:', error.message);
      return null;
    }
    return data as UserProfile;
  } catch (err) {
    console.error('Exception ensuring profile:', err);
    return null;
  }
}
