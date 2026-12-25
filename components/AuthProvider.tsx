"use client";

import { createContext, useContext, useEffect, useState } from "react";
import type { User } from "@supabase/supabase-js";
import { supabase } from "@/lib/supabase";
import {
  setCurrentUserId,
  getCurrentUserId,
  syncFromSupabase,
  PROGRESS_EVENT,
} from "@/lib/storage";
import {
  syncStreakFromSupabase,
  resetStreakSyncState,
  STREAK_EVENT,
} from "@/lib/streak";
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

function notifyLocalDataChanged() {
  if (typeof window === "undefined") return;
  window.dispatchEvent(new Event(PROGRESS_EVENT));
  window.dispatchEvent(new Event(STREAK_EVENT));
  window.dispatchEvent(new Event(CUSTOM_EVENT));
}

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

    function applyUser(u: User | null) {
      const nextId = u?.id ?? null;
      // If the signed-in user actually changed, reset streak sync state so
      // the new session re-syncs from Supabase before pushing anything.
      if (getCurrentUserId() !== nextId) {
        resetStreakSyncState();
      }
      setCurrentUserId(nextId);
      setUser(u);
      setLoading(false);

      if (u) {
        setTimeout(() => {
          void syncFromSupabase().catch(() => {});
          void syncStreakFromSupabase().catch(() => {});
        }, 0);
      } else {
        notifyLocalDataChanged();
      }
    }

    function finish(u: User | null) {
      if (!active || settled) return;
      settled = true;
      applyUser(u);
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
      applyUser(session?.user ?? null);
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
    resetStreakSyncState();
    notifyLocalDataChanged();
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