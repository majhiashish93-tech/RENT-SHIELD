import { createContext } from 'react';
import type { User, Session } from '@supabase/supabase-js';
import type { UserRole, UserProfile } from '../types';

export interface AuthContextType {
  user: User | null;
  session: Session | null;
  profile: UserProfile | null;
  role: UserRole | null;
  isLoading: boolean;
  isConfigured: boolean;
  isRecoveryMode: boolean;
  clearRecoveryMode: () => void;
  signIn: (email: string, password: string) => Promise<{ success: boolean; error?: string; role?: UserRole }>;
  signUp: (
    fullName: string, 
    email: string, 
    password: string, 
    role: UserRole
  ) => Promise<{ success: boolean; requiresEmailConfirmation?: boolean; error?: string; role?: UserRole }>;
  signOut: () => Promise<void>;
  resetPasswordForEmail: (email: string) => Promise<{ success: boolean; error?: string }>;
  updateUserPassword: (password: string) => Promise<{ success: boolean; error?: string }>;
  updateProfileName: (newName: string) => Promise<{ success: boolean; error?: string }>;
  refreshProfile: () => Promise<void>;
}

export const AuthContext = createContext<AuthContextType | undefined>(undefined);
