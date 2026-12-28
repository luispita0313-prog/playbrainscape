import { createContext, createElement, useCallback, useContext, useEffect, useMemo, useState, type ReactNode } from "react";
import type { Session, User } from "@supabase/supabase-js";
import { supabase } from "../lib/supabase";

type AuthActionResult = { error: string | null };

type AuthContextValue = {
  session: Session | null;
  user: User | null;
  isPro: boolean;
  loading: boolean;
  authAvailable: boolean;
  signInWithEmail: (email: string) => Promise<AuthActionResult>;
  signOut: () => Promise<AuthActionResult>;
};

const AuthContext = createContext<AuthContextValue | null>(null);

export function AuthProvider({ children }: { children: ReactNode }) {
  const [session, setSession] = useState<Session | null>(null);
  const [sessionLoading, setSessionLoading] = useState(Boolean(supabase));
  const [profileLoading, setProfileLoading] = useState(false);
  const [profileUserId, setProfileUserId] = useState<string | null>(null);
  const [profileIsPro, setProfileIsPro] = useState(false);

  useEffect(() => {
    if (!supabase) {
      setSession(null);
      setSessionLoading(false);
      return;
    }

    let active = true;
    let authEventReceived = false;
    const { data: { subscription } } = supabase.auth.onAuthStateChange((_event, nextSession) => {
      authEventReceived = true;
      if (!active) return;
      setSession(nextSession);
      setSessionLoading(false);
    });

    void Promise.resolve(supabase.auth.getSession()).then(({ data, error }) => {
      if (!active || authEventReceived) return;
      if (error) console.error("Could not restore the Supabase session.", error);
      setSession(data.session);
      setSessionLoading(false);
    }).catch((error: unknown) => {
      if (!active || authEventReceived) return;
      console.error("Could not restore the Supabase session.", error);
      setSessionLoading(false);
    });

    return () => {
      active = false;
      subscription.unsubscribe();
    };
  }, []);

  const userId = session?.user.id ?? null;

  useEffect(() => {
    if (!supabase || !userId) {
      setProfileUserId(null);
      setProfileIsPro(false);
      setProfileLoading(false);
      return;
    }

    let active = true;
    setProfileLoading(true);
    void Promise.resolve(supabase
      .from("profiles")
      .select("is_pro")
      .eq("id", userId)
      .maybeSingle())
      .then(({ data, error }) => {
        if (!active) return;
        if (error) {
          console.error("Could not load the account's Golden Archive status.", error);
          setProfileIsPro(false);
        } else {
          setProfileIsPro(data?.is_pro === true);
        }
        setProfileUserId(userId);
        setProfileLoading(false);
      })
      .catch((error: unknown) => {
        if (!active) return;
        console.error("Could not load the account's Golden Archive status.", error);
        setProfileIsPro(false);
        setProfileUserId(userId);
        setProfileLoading(false);
      });

    return () => {
      active = false;
    };
  }, [userId]);

  const signInWithEmail = useCallback(async (email: string): Promise<AuthActionResult> => {
    if (!supabase) {
      return { error: "Email sign-in is unavailable right now. You can keep playing as a guest." };
    }
    try {
      const { error } = await supabase.auth.signInWithOtp({
        email: email.trim(),
        options: { emailRedirectTo: window.location.origin },
      });
      return { error: error?.message ?? null };
    } catch (error) {
      console.error("Could not send the sign-in link.", error);
      return { error: "We couldn't send your sign-in link. Please try again." };
    }
  }, []);

  const signOut = useCallback(async (): Promise<AuthActionResult> => {
    if (!supabase) return { error: null };
    try {
      const { error } = await supabase.auth.signOut();
      return { error: error?.message ?? null };
    } catch (error) {
      console.error("Could not sign out of Supabase.", error);
      return { error: "We couldn't sign you out. Please try again." };
    }
  }, []);

  const value = useMemo<AuthContextValue>(() => ({
    session,
    user: session?.user ?? null,
    isPro: Boolean(userId && profileUserId === userId && profileIsPro),
    loading: sessionLoading || Boolean(userId && (profileLoading || profileUserId !== userId)),
    authAvailable: Boolean(supabase),
    signInWithEmail,
    signOut,
  }), [
    profileIsPro,
    profileLoading,
    profileUserId,
    session,
    sessionLoading,
    signInWithEmail,
    signOut,
    userId,
  ]);

  return createElement(AuthContext.Provider, { value }, children);
}

export function useAuth(): AuthContextValue {
  const value = useContext(AuthContext);
  if (!value) throw new Error("useAuth must be used inside AuthProvider.");
  return value;
}
