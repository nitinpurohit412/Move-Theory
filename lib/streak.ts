import { supabase } from '@/lib/supabase';
import { getCurrentUserId } from '@/lib/storage';

export const STREAK_EVENT = 'move-theory:streak';

const KEY = 'move-theory:streak:v1';

export type StreakData = {
  userId: string | null;
  currentStreak: number;
  longestStreak: number;
  lastActiveDate: string | null; // YYYY-MM-DD local date
  totalActiveDays: number;
  updatedAt: number;
};

const DEFAULT_STREAK: StreakData = {
  userId: null,
  currentStreak: 0,
  longestStreak: 0,
  lastActiveDate: null,
  totalActiveDays: 0,
  updatedAt: 0,
};

export function getLocalDateString(date = new Date()): string {
  const y = date.getFullYear();
  const m = String(date.getMonth() + 1).padStart(2, '0');
  const d = String(date.getDate()).padStart(2, '0');
  return `${y}-${m}-${d}`;
}

function getYesterdayDateString(): string {
  const d = new Date();
  d.setDate(d.getDate() - 1);
  return getLocalDateString(d);
}

export function loadStreak(): StreakData {
  if (typeof window === 'undefined') return { ...DEFAULT_STREAK };

  try {
    const raw = window.localStorage.getItem(KEY);
    if (!raw) return { ...DEFAULT_STREAK };

    const parsed = JSON.parse(raw) as Partial<StreakData>;
    const owner = typeof parsed.userId === 'string' ? parsed.userId : null;
    const currentUserId = getCurrentUserId();

    // Never expose a streak owned by one account to a different account
    // (or to an anonymous/signed-out session). Anonymous data (owner === null)
    // is still allowed to carry over into a signed-in account.
    if (owner && owner !== currentUserId) {
      return { ...DEFAULT_STREAK };
    }

    return {
      userId: owner,
      currentStreak:
        typeof parsed.currentStreak === 'number' ? parsed.currentStreak : 0,
      longestStreak:
        typeof parsed.longestStreak === 'number' ? parsed.longestStreak : 0,
      lastActiveDate:
        typeof parsed.lastActiveDate === 'string'
          ? parsed.lastActiveDate
          : null,
      totalActiveDays:
        typeof parsed.totalActiveDays === 'number'
          ? parsed.totalActiveDays
          : 0,
      updatedAt: typeof parsed.updatedAt === 'number' ? parsed.updatedAt : 0,
    };
  } catch {
    return { ...DEFAULT_STREAK };
  }
}

export function saveStreak(data: StreakData) {
  if (typeof window === 'undefined') return;

  try {
    window.localStorage.setItem(KEY, JSON.stringify(data));
    window.dispatchEvent(new Event(STREAK_EVENT));
  } catch {
    // ignore storage errors
  }
}

export function resetLocalStreak() {
  if (typeof window === 'undefined') return;

  try {
    window.localStorage.removeItem(KEY);
    window.dispatchEvent(new Event(STREAK_EVENT));
  } catch {
    // ignore
  }
}

export function getStreakSummary() {
  const data = loadStreak();
  const today = getLocalDateString();
  const yesterday = getYesterdayDateString();

  const isActiveToday = data.lastActiveDate === today;
  const isBroken =
    data.lastActiveDate !== null &&
    data.lastActiveDate !== today &&
    data.lastActiveDate !== yesterday;

  const currentStreak = isBroken ? 0 : data.currentStreak;

  return {
    ...data,
    currentStreak,
    isActiveToday,
    isBroken,
  };
}

export function recordActivity(): {
  incremented: boolean;
  streak: number;
  longestStreak: number;
  isActiveToday: boolean;
} {
  const userId = getCurrentUserId();
  let data = loadStreak();

  // Defensive: loadStreak() already filters foreign data, but keep this
  // guard in case a caller ever feeds in a stale store.
  if (data.userId && data.userId !== userId) {
    data = { ...DEFAULT_STREAK, userId };
  }

  const today = getLocalDateString();
  const yesterday = getYesterdayDateString();

  if (data.lastActiveDate === today) {
    return {
      incremented: false,
      streak: data.currentStreak,
      longestStreak: data.longestStreak,
      isActiveToday: true,
    };
  }

  let newStreak = 1;
  if (data.lastActiveDate === yesterday) {
    newStreak = data.currentStreak + 1;
  }

  const updated: StreakData = {
    userId: userId ?? data.userId,
    currentStreak: newStreak,
    longestStreak: Math.max(data.longestStreak, newStreak),
    lastActiveDate: today,
    totalActiveDays: data.totalActiveDays + 1,
    updatedAt: Date.now(),
  };

  saveStreak(updated);
  void pushStreakToSupabase(updated);

  return {
    incremented: true,
    streak: updated.currentStreak,
    longestStreak: updated.longestStreak,
    isActiveToday: true,
  };
}

async function pushStreakToSupabase(data: StreakData) {
  if (!supabase) return;

  const currentUserId = getCurrentUserId();
  const userId = data.userId ?? currentUserId;
  if (!userId) return;

  // Never write a streak under an account that isn't the active session.
  if (currentUserId && userId !== currentUserId) return;

  try {
    await supabase.from('user_streaks').upsert(
      {
        user_id: userId,
        current_streak: data.currentStreak,
        longest_streak: data.longestStreak,
        last_active_date: data.lastActiveDate,
        total_active_days: data.totalActiveDays,
        updated_at: new Date(data.updatedAt).toISOString(),
      },
      { onConflict: 'user_id' }
    );
  } catch {
    // ignore if table not created or network error
  }
}

export async function syncStreakFromSupabase() {
  if (!supabase) return;

  const userId = getCurrentUserId();
  if (!userId) return;

  try {
    const { data, error } = await supabase
      .from('user_streaks')
      .select('*')
      .eq('user_id', userId)
      .maybeSingle();

    if (error) return;

    // loadStreak() now returns DEFAULT for foreign data, so `local` is
    // already safe to merge — this is just an extra guard.
    let local = loadStreak();
    if (local.userId && local.userId !== userId) {
      local = { ...DEFAULT_STREAK };
    }

    if (!data) {
      if (local.lastActiveDate) {
        await pushStreakToSupabase({ ...local, userId });
      }
      return;
    }

    const remote: StreakData = {
      userId,
      currentStreak: Number(data.current_streak ?? 0),
      longestStreak: Number(data.longest_streak ?? 0),
      lastActiveDate: data.last_active_date
        ? String(data.last_active_date)
        : null,
      totalActiveDays: Number(data.total_active_days ?? 0),
      updatedAt: data.updated_at
        ? new Date(data.updated_at).getTime()
        : 0,
    };

    const localTime = local.lastActiveDate
      ? new Date(local.lastActiveDate).getTime()
      : 0;
    const remoteTime = remote.lastActiveDate
      ? new Date(remote.lastActiveDate).getTime()
      : 0;

    const remoteWins =
      remoteTime > localTime ||
      (remoteTime === localTime && remote.longestStreak > local.longestStreak);

    const merged: StreakData = remoteWins
      ? remote
      : { ...local, userId };

    saveStreak(merged);

    if (!remoteWins && local.lastActiveDate) {
      await pushStreakToSupabase(merged);
    }
  } catch {
    // ignore
  }
}