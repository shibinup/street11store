"use client";

import React, {
  createContext,
  useCallback,
  useContext,
  useEffect,
  useMemo,
  useRef,
  useState,
} from "react";
import {
  getRedirectResult,
  onAuthStateChanged,
  signInWithPopup,
  signInWithRedirect,
  signOut,
  type User,
} from "firebase/auth";
import { auth, googleProvider } from "@/app/lib/firebase";

interface AuthContextValue {
  user: User | null;
  loading: boolean;
  isSigningIn: boolean;
  isLoggingOut: boolean;
  authError: string | null;
  signInWithGoogle: () => Promise<void>;
  logout: () => Promise<void>;
  clearAuthError: () => void;
}

const AuthContext = createContext<AuthContextValue | null>(null);

async function syncUserWithBackend(firebaseUser: User): Promise<void> {
  const idToken = await firebaseUser.getIdToken();
  const res = await fetch("/api/auth/sync-user", {
    method: "POST",
    headers: {
      Authorization: `Bearer ${idToken}`,
    },
  });

  if (!res.ok) {
    const body = (await res.json().catch(() => null)) as { error?: string } | null;
    throw new Error(body?.error || "Failed to register user profile.");
  }
}

function getReadableAuthError(err: unknown): string {
  const code = (err as { code?: string })?.code;
  switch (code) {
    case "auth/popup-closed-by-user":
    case "auth/cancelled-popup-request":
      return "";
    case "auth/network-request-failed":
      return "Network error. Please check your connection and try again.";
    case "auth/account-exists-with-different-credential":
      return "An account already exists with a different sign-in method.";
    case "auth/user-disabled":
      return "This account has been disabled.";
    default:
      return err instanceof Error ? err.message : "Authentication failed. Please try again.";
  }
}

export function AuthProvider({ children }: { children: React.ReactNode }) {
  const [user, setUser] = useState<User | null>(null);
  const [loading, setLoading] = useState(true);
  const [isSigningIn, setIsSigningIn] = useState(false);
  const [isLoggingOut, setIsLoggingOut] = useState(false);
  const [authError, setAuthError] = useState<string | null>(null);

  const syncedUidRef = useRef<string | null>(null);

  const ensureUserSynced = useCallback(async (firebaseUser: User) => {
    if (syncedUidRef.current === firebaseUser.uid) {
      return;
    }
    syncedUidRef.current = firebaseUser.uid;
    try {
      await syncUserWithBackend(firebaseUser);
    } catch (error) {
      syncedUidRef.current = null;
      console.error("USER_SYNC_ERROR:", error);
    }
  }, []);

  useEffect(() => {
    let active = true;

    getRedirectResult(auth)
      .then((result) => {
        if (active && result?.user) {
          void ensureUserSynced(result.user);
        }
      })
      .catch((err) => {
        if (!active) return;
        const message = getReadableAuthError(err);
        if (message) setAuthError(message);
      });

    const unsubscribe = onAuthStateChanged(auth, (firebaseUser) => {
      if (!active) return;
      setUser(firebaseUser);
      setLoading(false);

      if (firebaseUser) {
        void ensureUserSynced(firebaseUser);
      } else {
        syncedUidRef.current = null;
      }
    });

    return () => {
      active = false;
      unsubscribe();
    };
  }, [ensureUserSynced]);

  const signInWithGoogle = useCallback(async () => {
    setAuthError(null);
    setIsSigningIn(true);

    try {
      const credential = await signInWithPopup(auth, googleProvider);
      if (credential.user) {
        syncedUidRef.current = credential.user.uid;
        await syncUserWithBackend(credential.user);
      }
    } catch (err: unknown) {
      const code = (err as { code?: string })?.code;
      if (code === "auth/popup-blocked") {
        await signInWithRedirect(auth, googleProvider);
        return;
      }

      syncedUidRef.current = null;
      const message = getReadableAuthError(err);
      if (message) {
        setAuthError(message);
      }
    } finally {
      setIsSigningIn(false);
    }
  }, []);

  const logout = useCallback(async () => {
    setAuthError(null);
    setIsLoggingOut(true);
    try {
      await signOut(auth);
      syncedUidRef.current = null;
    } catch (err: unknown) {
      const message = getReadableAuthError(err);
      setAuthError(message || "Failed to log out. Please try again.");
    } finally {
      setIsLoggingOut(false);
    }
  }, []);

  const clearAuthError = useCallback(() => {
    setAuthError(null);
  }, []);

  const value = useMemo<AuthContextValue>(
    () => ({
      user,
      loading,
      isSigningIn,
      isLoggingOut,
      authError,
      signInWithGoogle,
      logout,
      clearAuthError,
    }),
    [user, loading, isSigningIn, isLoggingOut, authError, signInWithGoogle, logout, clearAuthError]
  );

  return <AuthContext.Provider value={value}>{children}</AuthContext.Provider>;
}

export function useAuth(): AuthContextValue {
  const ctx = useContext(AuthContext);
  if (!ctx) {
    throw new Error("useAuth must be used inside AuthProvider.");
  }
  return ctx;
}
