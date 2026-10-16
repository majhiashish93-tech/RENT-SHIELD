import React, { useState, useEffect, type ReactNode } from 'react';
import type { User, Session } from '@supabase/supabase-js';
import { 
  supabase, 
  isSupabaseConfigured, 
  fetchUserProfile, 
  ensureUserProfile,
  formatAuthError 
} from '../lib/supabase';
import type { UserRole, UserProfile } from '../types';
import { AuthContext } from './authContextDef';

export const AuthProvider: React.FC<{ children: ReactNode }> = ({ children }) => {
  const [user, setUser] = useState<User | null>(null);
  const [session, setSession] = useState<Session | null>(null);
  const [profile, setProfile] = useState<UserProfile | null>(null);
  const [isLoading, setIsLoading] = useState<boolean>(isSupabaseConfigured);
  const [isRecoveryMode, setIsRecoveryMode] = useState<boolean>(() => 
    typeof window !== 'undefined' && 
    (window.location.hash.includes('type=recovery') || window.location.hash.includes('reset-password'))
  );

  // Initialize and listen to auth changes in Supabase
  useEffect(() => {
    if (!isSupabaseConfigured) {
      return;
    }

    let mounted = true;

    // 1. Get initial session from real Supabase client
    const initSession = async () => {
      try {
        const { data: { session: initialSession }, error } = await supabase.auth.getSession();
        if (error) {
          console.warn('Supabase getSession error:', error.message);
        }

        if (initialSession && mounted) {
          setSession(initialSession);
          setUser(initialSession.user);

          const fetchedProfile = await fetchUserProfile(initialSession.user.id);
          if (fetchedProfile && mounted) {
            setProfile(fetchedProfile);
          } else if (mounted) {
            // Profile fallback if trigger had a momentary latency
            const metaRole = (initialSession.user.user_metadata?.role as UserRole) || 'tenant';
            const metaName = (initialSession.user.user_metadata?.full_name as string) || 
              initialSession.user.email?.split('@')[0] || 'RentShield User';
            
            const fallbackProfile = await ensureUserProfile(
              initialSession.user.id,
              initialSession.user.email || '',
              metaName,
              metaRole
            );
            if (fallbackProfile && mounted) {
              setProfile(fallbackProfile);
            }
          }
        }
      } catch (err) {
        console.error('Session initialization error:', err);
      } finally {
        if (mounted) setIsLoading(false);
      }
    };

    initSession();

    // 2. Subscribe to auth state changes from Supabase
    const { data: { subscription } } = supabase.auth.onAuthStateChange(async (event, newSession) => {
      if (!mounted) return;

      if (event === 'PASSWORD_RECOVERY') {
        setIsRecoveryMode(true);
      }

      setSession(newSession);
      setUser(newSession?.user ?? null);

      if (newSession?.user) {
        const p = await fetchUserProfile(newSession.user.id);
        if (p && mounted) {
          setProfile(p);
        } else if (mounted) {
          const metaRole = (newSession.user.user_metadata?.role as UserRole) || 'tenant';
          const metaName = (newSession.user.user_metadata?.full_name as string) || 
            newSession.user.email?.split('@')[0] || 'RentShield User';
          
          const fallbackProfile = await ensureUserProfile(
            newSession.user.id,
            newSession.user.email || '',
            metaName,
            metaRole
          );
          if (fallbackProfile && mounted) {
            setProfile(fallbackProfile);
          }
        }
      } else {
        setProfile(null);
      }

      setIsLoading(false);
    });

    return () => {
      mounted = false;
      subscription.unsubscribe();
    };
  }, []);

  const refreshProfile = async () => {
    if (!user) return;
    if (isSupabaseConfigured) {
      const p = await fetchUserProfile(user.id);
      if (p) setProfile(p);
    }
  };

  const clearRecoveryMode = () => {
    setIsRecoveryMode(false);
  };

  // Real Supabase Sign In (No silent demo fallback)
  const signIn = async (email: string, password: string) => {
    if (!isSupabaseConfigured) {
      return {
        success: false,
        error: 'Supabase project not connected. Please configure VITE_SUPABASE_URL and VITE_SUPABASE_ANON_KEY in .env.local to enable real database authentication.',
      };
    }

    setIsLoading(true);
    try {
      const { data, error } = await supabase.auth.signInWithPassword({
        email: email.trim(),
        password,
      });

      if (error) {
        setIsLoading(false);
        return { success: false, error: formatAuthError(error) };
      }

      if (data.user) {
        let p = await fetchUserProfile(data.user.id);
        if (!p) {
          const metaRole = (data.user.user_metadata?.role as UserRole) || 'tenant';
          const metaName = (data.user.user_metadata?.full_name as string) || 
            data.user.email?.split('@')[0] || 'RentShield User';
          p = await ensureUserProfile(data.user.id, data.user.email || '', metaName, metaRole);
        }
        setProfile(p);
        setIsLoading(false);
        return { success: true, role: p?.role || (data.user.user_metadata?.role as UserRole) || 'tenant' };
      }

      setIsLoading(false);
      return { success: true };
    } catch (err) {
      setIsLoading(false);
      return { success: false, error: formatAuthError(err) };
    }
  };

  // Real Supabase Sign Up (No silent demo fallback)
  const signUp = async (
    fullName: string, 
    email: string, 
    password: string, 
    role: UserRole
  ) => {
    if (!isSupabaseConfigured) {
      return {
        success: false,
        error: 'Supabase project not connected. Please configure VITE_SUPABASE_URL and VITE_SUPABASE_ANON_KEY in .env.local to enable real user registration.',
      };
    }

    setIsLoading(true);
    try {
      const { data, error } = await supabase.auth.signUp({
        email: email.trim(),
        password,
        options: {
          data: {
            full_name: fullName.trim(),
            role,
          },
        },
      });

      if (error) {
        setIsLoading(false);
        return { success: false, error: formatAuthError(error) };
      }

      // Check if email confirmation is required by Supabase project settings
      if (data.user && (!data.session || data.user.identities?.length === 0)) {
        setIsLoading(false);
        return { 
          success: true, 
          requiresEmailConfirmation: true, 
          role 
        };
      }

      if (data.user) {
        let p = await fetchUserProfile(data.user.id);
        if (!p) {
          p = await ensureUserProfile(data.user.id, data.user.email || email, fullName, role);
        }
        setProfile(p);
      }

      setIsLoading(false);
      return { success: true, role };
    } catch (err) {
      setIsLoading(false);
      return { success: false, error: formatAuthError(err) };
    }
  };

  // Real Supabase Sign Out
  const signOut = async () => {
    setIsLoading(true);
    try {
      if (isSupabaseConfigured) {
        await supabase.auth.signOut();
      }
    } catch (err) {
      console.warn('Sign out warning:', err);
    } finally {
      setUser(null);
      setSession(null);
      setProfile(null);
      setIsLoading(false);
    }
  };

  // Real Supabase Password Reset request
  const resetPasswordForEmail = async (email: string) => {
    if (!isSupabaseConfigured) {
      return {
        success: false,
        error: 'Supabase project not connected. Please configure VITE_SUPABASE_URL and VITE_SUPABASE_ANON_KEY in .env.local.',
      };
    }

    try {
      const redirectUrl = `${window.location.origin}/#reset-password`;
      const { error } = await supabase.auth.resetPasswordForEmail(email.trim(), {
        redirectTo: redirectUrl,
      });

      if (error) {
        return { success: false, error: formatAuthError(error) };
      }
      return { success: true };
    } catch (err) {
      return { success: false, error: formatAuthError(err) };
    }
  };

  // Real Supabase Password Update
  const updateUserPassword = async (password: string) => {
    if (!isSupabaseConfigured) {
      return {
        success: false,
        error: 'Supabase project not connected. Please configure VITE_SUPABASE_URL and VITE_SUPABASE_ANON_KEY in .env.local.',
      };
    }

    try {
      const { error } = await supabase.auth.updateUser({ password });
      if (error) {
        return { success: false, error: formatAuthError(error) };
      }
      setIsRecoveryMode(false);
      return { success: true };
    } catch (err) {
      return { success: false, error: formatAuthError(err) };
    }
  };

  // Real Supabase Profile Update
  const updateProfileName = async (newName: string) => {
    if (!user || !profile) return { success: false, error: 'User not signed in.' };
    
    if (!isSupabaseConfigured) {
      return {
        success: false,
        error: 'Supabase project not connected. Cannot update database profile without active Supabase connection.',
      };
    }

    try {
      const { error } = await supabase
        .from('profiles')
        .update({ full_name: newName.trim(), updated_at: new Date().toISOString() })
        .eq('id', user.id);

      if (error) {
        return { success: false, error: error.message };
      }

      setProfile(prev => prev ? { ...prev, full_name: newName.trim() } : null);
      return { success: true };
    } catch (err) {
      return { success: false, error: formatAuthError(err) };
    }
  };

  const role = profile?.role || (user?.user_metadata?.role as UserRole) || null;

  return (
    <AuthContext.Provider
      value={{
        user,
        session,
        profile,
        role,
        isLoading,
        isConfigured: isSupabaseConfigured,
        isRecoveryMode,
        clearRecoveryMode,
        signIn,
        signUp,
        signOut,
        resetPasswordForEmail,
        updateUserPassword,
        updateProfileName,
        refreshProfile,
      }}
    >
      {children}
    </AuthContext.Provider>
  );
};
