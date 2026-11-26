import React, { createContext, useCallback, useContext, useEffect, useState } from 'react';
import {
  onAuthStateChanged,
  signInWithPopup,
  signOut as firebaseSignOut,
  type User,
} from 'firebase/auth';
import { auth, googleAuthProvider } from '../lib/firebase';
import { apiRequest } from '../lib/api';

interface AuthContextValue {
  user: User | null;
  token: string | null;
  isAdmin: boolean;
  loading: boolean;
  authError: string | null;
  signInWithGoogle: () => Promise<void>;
  signOut: () => Promise<void>;
  refreshSession: () => Promise<string | null>;
}

const AuthContext = createContext<AuthContextValue | undefined>(undefined);

export function AuthProvider({ children }: { children: React.ReactNode }) {
  const [user, setUser] = useState<User | null>(null);
  const [token, setToken] = useState<string | null>(null);
  const [isAdmin, setIsAdmin] = useState(false);
  const [loading, setLoading] = useState(true);
  const [authError, setAuthError] = useState<string | null>(null);

  const syncBackendSession = useCallback(async (firebaseUser: User | null) => {
    if (!firebaseUser) {
      setToken(null);
      setIsAdmin(false);
      setLoading(false);
      return;
    }

    try {
      const idToken = await firebaseUser.getIdToken();
      setToken(idToken);
      const me = await apiRequest<{ isAdmin: boolean }>('/api/auth/me', {
        token: idToken,
      });
      setIsAdmin(Boolean(me.isAdmin));
      setAuthError(null);
    } catch (err) {
      console.error('Failed to verify admin session:', err);
      setIsAdmin(false);
      setAuthError(err instanceof Error ? err.message : 'Unable to verify account session.');
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    const unsubscribe = onAuthStateChanged(auth, (firebaseUser) => {
      setUser(firebaseUser);
      void syncBackendSession(firebaseUser);
    });
    return () => unsubscribe();
  }, [syncBackendSession]);

  const signInWithGoogle = useCallback(async () => {
    setAuthError(null);
    try {
      const result = await signInWithPopup(auth, googleAuthProvider);
      await syncBackendSession(result.user);
    } catch (err: any) {
      const msg = err?.message || 'Google sign-in was cancelled or failed.';
      setAuthError(msg);
      throw err;
    }
  }, [syncBackendSession]);

  const signOut = useCallback(async () => {
    await firebaseSignOut(auth);
    setToken(null);
    setIsAdmin(false);
    setAuthError(null);
  }, []);

  const refreshSession = useCallback(async () => {
    if (!auth.currentUser) return null;
    const freshToken = await auth.currentUser.getIdToken(true);
    setToken(freshToken);
    return freshToken;
  }, []);

  return (
    <AuthContext.Provider
      value={{
        user,
        token,
        isAdmin,
        loading,
        authError,
        signInWithGoogle,
        signOut,
        refreshSession,
      }}
    >
      {children}
    </AuthContext.Provider>
  );
}

export function useAuth() {
  const ctx = useContext(AuthContext);
  if (!ctx) {
    throw new Error('useAuth must be used within AuthProvider');
  }
  return ctx;
}
