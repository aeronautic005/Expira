import React, { createContext, useContext, useEffect, useMemo, useState } from 'react';
import AsyncStorage from '@react-native-async-storage/async-storage';
import { isSupabaseConfigured, supabase } from '../services/supabase';

const GUEST_USER_KEY = '@expira/guest_profile_v1';

const AuthContext = createContext(null);

export function AuthProvider({ children }) {
  const [user, setUser] = useState(null);
  const [loading, setLoading] = useState(true);
  const [authError, setAuthError] = useState('');

  useEffect(() => {
    let mounted = true;
    let subscription = null;

    async function bootstrap() {
      try {
        if (isSupabaseConfigured && supabase) {
          const { data } = await supabase.auth.getSession();
          if (mounted && data?.session?.user) {
            const u = data.session.user;
            setUser({
              id: u.id,
              email: u.email,
              name: u.user_metadata?.name || u.email?.split('@')[0] || 'Friend',
              isGuest: false,
            });
            setLoading(false);
            return;
          }

          const listener = supabase.auth.onAuthStateChange((_event, session) => {
            if (!mounted) return;
            if (session?.user) {
              const u = session.user;
              setUser({
                id: u.id,
                email: u.email,
                name: u.user_metadata?.name || u.email?.split('@')[0] || 'Friend',
                isGuest: false,
              });
            }
          });
          subscription = listener?.data?.subscription;
        }

        // Check if user previously entered Guest / Local Offline Mode
        const savedGuest = await AsyncStorage.getItem(GUEST_USER_KEY);
        if (mounted && savedGuest) {
          setUser(JSON.parse(savedGuest));
        }
      } catch {
        // Ignore bootstrap errors and show Welcome screen
      } finally {
        if (mounted) setLoading(false);
      }
    }

    bootstrap();
    return () => {
      mounted = false;
      subscription?.unsubscribe?.();
    };
  }, []);

  const continueAsGuest = async (displayName = 'My Pantry') => {
    setAuthError('');
    const guestProfile = {
      id: 'local-guest',
      email: null,
      name: displayName.trim() || 'My Pantry',
      isGuest: true,
    };
    await AsyncStorage.setItem(GUEST_USER_KEY, JSON.stringify(guestProfile));
    setUser(guestProfile);
  };

  const signInWithEmail = async (email, password) => {
    setAuthError('');
    if (!isSupabaseConfigured || !supabase) {
      setAuthError('Supabase keys not found in .env yet. Use "Continue Offline" for now!');
      return false;
    }
    const { error } = await supabase.auth.signInWithPassword({
      email: email.trim(),
      password,
    });
    if (error) {
      setAuthError(error.message);
      return false;
    }
    await AsyncStorage.removeItem(GUEST_USER_KEY);
    return true;
  };

  const signUpWithEmail = async (name, email, password) => {
    setAuthError('');
    if (!isSupabaseConfigured || !supabase) {
      setAuthError('Supabase keys not found in .env yet. Use "Continue Offline" for now!');
      return false;
    }
    const { data, error } = await supabase.auth.signUp({
      email: email.trim(),
      password,
      options: { data: { name: name.trim() || 'Friend' } },
    });
    if (error) {
      setAuthError(error.message);
      return false;
    }
    await AsyncStorage.removeItem(GUEST_USER_KEY);
    if (data?.user && !data.session) {
      setAuthError('Check your email to confirm your account, then sign in.');
      return false;
    }
    return true;
  };

  const updateDisplayName = async (nextName) => {
    const clean = nextName.trim();
    if (!clean || !user) return;
    const updated = { ...user, name: clean };
    setUser(updated);
    if (user.isGuest) {
      await AsyncStorage.setItem(GUEST_USER_KEY, JSON.stringify(updated)).catch(() => {});
    } else if (isSupabaseConfigured && supabase) {
      await supabase.auth.updateUser({ data: { name: clean } }).catch(() => {});
    }
  };

  const signOut = async () => {
    setAuthError('');
    if (isSupabaseConfigured && supabase && !user?.isGuest) {
      await supabase.auth.signOut().catch(() => {});
    }
    await AsyncStorage.removeItem(GUEST_USER_KEY);
    setUser(null);
  };

  const value = useMemo(
    () => ({
      user,
      loading,
      authError,
      setAuthError,
      isCloudAvailable: isSupabaseConfigured,
      continueAsGuest,
      signInWithEmail,
      signUpWithEmail,
      updateDisplayName,
      signOut,
    }),
    [user, loading, authError]
  );

  return <AuthContext.Provider value={value}>{children}</AuthContext.Provider>;
}

export function useAuth() {
  const ctx = useContext(AuthContext);
  if (!ctx) throw new Error('useAuth must be used inside AuthProvider');
  return ctx;
}
