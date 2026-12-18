import React, { createContext, useCallback, useContext, useEffect, useState } from 'react';
import { onAuthStateChanged, type User } from 'firebase/auth';
import { auth, isFirebaseConfigured } from '../firebase/config';
import { getUserPreferences, getUserProfile, upsertUserProfile } from '../services/dbService';
import type { UserPreferences, UserProfile } from '../types';

interface AuthContextValue {
  user: User | null;
  profile: UserProfile | null;
  preferences: UserPreferences | null;
  loading: boolean;
  firebaseReady: boolean;
  refreshProfile: () => Promise<void>;
  refreshPreferences: () => Promise<void>;
}

const AuthContext = createContext<AuthContextValue>({
  user: null,
  profile: null,
  preferences: null,
  loading: true,
  firebaseReady: isFirebaseConfigured,
  refreshProfile: async () => {},
  refreshPreferences: async () => {},
});

export function AuthProvider({ children }: { children: React.ReactNode }) {
  const [user, setUser] = useState<User | null>(null);
  const [profile, setProfile] = useState<UserProfile | null>(null);
  const [preferences, setPreferences] = useState<UserPreferences | null>(null);
  const [loading, setLoading] = useState(true);

  const loadProfile = useCallback(async (firebaseUser: User | null) => {
    if (!firebaseUser) {
      setProfile(null);
      return;
    }
    try {
      await upsertUserProfile({
        userId: firebaseUser.uid,
        displayName: firebaseUser.displayName || firebaseUser.email?.split('@')[0] || 'NEXORA User',
        email: firebaseUser.email || '',
        photoURL: firebaseUser.photoURL || undefined,
      });
      const fetched = await getUserProfile(firebaseUser.uid);
      setProfile(fetched);
    } catch {
      setProfile({
        userId: firebaseUser.uid,
        displayName: firebaseUser.displayName || firebaseUser.email?.split('@')[0] || 'NEXORA User',
        email: firebaseUser.email || '',
        photoURL: firebaseUser.photoURL || undefined,
        plan: 'free',
      });
    }
  }, []);

  const loadPreferences = useCallback(async (firebaseUser: User | null) => {
    if (!firebaseUser) {
      setPreferences(null);
      return;
    }
    try {
      const prefs = await getUserPreferences(firebaseUser.uid);
      setPreferences(prefs);
    } catch {
      setPreferences({
        userId: firebaseUser.uid,
        theme: 'dark',
        emailNotifications: true,
        saveHistory: true,
        defaultModel: 'gemini-4-hydrogen',
        thinkingLevel: 'medium',
      });
    }
  }, []);

  useEffect(() => {
    if (!isFirebaseConfigured) {
      setLoading(false);
      return;
    }
    const unsubscribe = onAuthStateChanged(auth, async (nextUser) => {
      setUser(nextUser);
      if (nextUser) {
        await Promise.all([loadProfile(nextUser), loadPreferences(nextUser)]);
      } else {
        setProfile(null);
        setPreferences(null);
      }
      setLoading(false);
    });
    return unsubscribe;
  }, [loadProfile, loadPreferences]);

  return (
    <AuthContext.Provider
      value={{
        user,
        profile,
        preferences,
        loading,
        firebaseReady: isFirebaseConfigured,
        refreshProfile: () => loadProfile(user),
        refreshPreferences: () => loadPreferences(user),
      }}
    >
      {children}
    </AuthContext.Provider>
  );
}

export function useAuth(): AuthContextValue {
  return useContext(AuthContext);
}
