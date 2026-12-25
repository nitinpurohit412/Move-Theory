"use client";

import { createContext, useContext, useEffect, useState } from "react";
import type { User } from "@supabase/supabase-js";
import { supabase } from "@/lib/supabase";
import {
  setCurrentUserId,
  syncFromSupabase,
  clearLocalProgress,
} from "@/lib/storage";
import { resetLocalStreak, syncStreakFromSupabase } from "@/lib/streak";
import { CUSTOM_EVENT } from "@/lib/custom-openings";

type AuthResult = { error: string | null };
type SignUpResult = { error: string | null; needsConfirmation?: boolean };

type AuthContextValue = {
  user: User | null;
  displayName: string | null;
  loading: boolean;
  signIn: (email: string, password: string) => Promise<AuthResult>;
  signUp: (
    email: string,
    password: string,
    username: string,
  ) => Promise<SignUpResult>;
  signOut: () => Promise<void>;
};

const AuthContext = createContext<AuthContextValue | null>(null);

export function AuthProvider({ children }: { children: React.ReactNode }) {
  const [user, setUser] = useState<User | null>(null);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    if (!supabase) {
      setLoading(false);
      return;
    }

    let active = true;
    let settled = false;

    function finish(u: User | null) {
      if (!active || settled) return;
      settled = true;
      setUser(u);
      setCurrentUserId(u?.id ?? null);
      setLoading(false);
      if (u) {
        setTimeout(() => {
          void syncFromSupabase().catch(() => {});
          void syncStreakFromSupabase().catch(() => {});
        }, 0);
      } else {
        clearLocalProgress();
        resetLocalStreak();
        // Custom openings are owner-tagged and not cleared — firing the
        // event just makes listeners re-read (owner mismatch → empty list).
        window.dispatchEvent(new Event(CUSTOM_EVENT));
      }
    }

    const timeoutId = setTimeout(() => finish(null), 4000);

    supabase.auth
      .getSession()
      .then(({ data }) => {
        finish(data.session?.user ?? null);
      })
      .catch(() => {
        finish(null);
      });

    const { data: sub } = supabase.auth.onAuthStateChange((_event, session) => {
      if (!active) return;
      const u = session?.user ?? null;
      setUser(u);
      setCurrentUserId(u?.id ?? null);
      setLoading(false);
      if (u) {
        setTimeout(() => {
          void syncFromSupabase().catch(() => {});
          void syncStreakFromSupabase().catch(() => {});
        }, 0);
      } else {
        // canonical sign-out path (button or token expiry)
        clearLocalProgress();
        resetLocalStreak();
        window.dispatchEvent(new Event(CUSTOM_EVENT));
      }
    });

    return () => {
      active = false;
      clearTimeout(timeoutId);
      sub.subscription.unsubscribe();
    };
  }, []);

  const displayName =
    (typeof user?.user_metadata?.username === "string" &&
      user.user_metadata.username.trim()) ||
    user?.email?.split("@")[0] ||
    user?.email ||
    null;

  async function signIn(email: string, password: string): Promise<AuthResult> {
    if (!supabase) return { error: "Supabase is not configured." };
    const { error } = await supabase.auth.signInWithPassword({
      email,
      password,
    });
    return { error: error?.message ?? null };
  }

  async function signUp(
    email: string,
    password: string,
    username: string,
  ): Promise<SignUpResult> {
    if (!supabase) return { error: "Supabase is not configured." };

    const { data, error } = await supabase.auth.signUp({
      email,
      password,
      options: {
        data: { username: username.trim() },
      },
    });

    if (error) return { error: error.message };

    // If "Confirm email" is enabled in Supabase, signUp succeeds but returns
    // no session — the user must click the confirmation link first.
    return { error: null, needsConfirmation: !data.session };
  }

  async function signOut() {
    if (!supabase) return;
    try {
      await supabase.auth.signOut();
    } catch {
      // ignore
    }
    setCurrentUserId(null);
    clearLocalProgress();
    resetLocalStreak();
    // Custom openings are owner-tagged and preserved — just notify listeners
    // so the UI refreshes to the empty state.
    window.dispatchEvent(new Event(CUSTOM_EVENT));
    setUser(null);
  }

  return (
    <AuthContext.Provider
      value={{ user, displayName, loading, signIn, signUp, signOut }}
    >
      {children}
    </AuthContext.Provider>
  );
}

export function useAuth() {
  const ctx = useContext(AuthContext);
  if (!ctx) throw new Error("useAuth must be used inside AuthProvider");
  return ctx;
}