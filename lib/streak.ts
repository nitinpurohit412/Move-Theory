import { supabase } from '@/lib/supabase';
import { getCurrentUserId } from '@/lib/storage';

export const STREAK_EVENT = 'move-theory:streak';

const KEY = 'move-theory:streak:v1';

export type StreakData = {
  userId: string | null;
  currentStreak: number;
  longestStreak: number;
  lastActiveDate: string | null;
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

let syncedForUserId: string | null = null;
let syncInFlight: Promise<void> | null = null;
let syncInFlightUserId: string | null = null;

export function resetStreakSyncState() {
  syncedForUserId = null;
}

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

  if (data.userId && data.userId !== userId) {
    data = { ...DEFAULT_STREAK, userId };
  }

  const today = getLocalDateString();
  const yesterday = getYesterdayDateString();

  if (data.lastActiveDate === today) {
    if (userId && syncedForUserId !== userId) {
      void syncStreakFromSupabase();
    }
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

  if (userId) {
    if (syncedForUserId === userId) {
      void pushStreakToSupabase(updated);
    } else {
      void syncStreakFromSupabase();
    }
  }

  return {
    incremented: true,
    streak: updated.currentStreak,
    longestStreak: updated.longestStreak,
    isActiveToday: true,
  };
}

async function pushStreakToSupabase(data: StreakData): Promise<boolean> {
  if (!supabase) return false;

  const currentUserId = getCurrentUserId();
  const userId = data.userId ?? currentUserId;
  if (!userId) return false;
  if (currentUserId && userId !== currentUserId) return false;

  try {
    const { error } = await supabase.from('user_streaks').upsert(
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

    if (error) {
      console.error('[streak] Supabase upsert failed:', error);
      return false;
    }
    return true;
  } catch (err) {
    console.error('[streak] Supabase upsert threw:', err);
    return false;
  }
}

function mergeStreakData(
  local: StreakData,
  remote: StreakData,
  userId: string
): StreakData {
  if (!local.lastActiveDate) {
    return { ...remote, userId };
  }
  if (!remote.lastActiveDate) {
    return { ...local, userId };
  }

  const today = getLocalDateString();
  const yesterday = getYesterdayDateString();
  const lDate = local.lastActiveDate;
  const rDate = remote.lastActiveDate;

  if (lDate === rDate) {
    const currentStreak = Math.max(local.currentStreak, remote.currentStreak);
    return {
      userId,
      currentStreak,
      longestStreak: Math.max(
        local.longestStreak,
        remote.longestStreak,
        currentStreak
      ),
      lastActiveDate: lDate,
      totalActiveDays: Math.max(local.totalActiveDays, remote.totalActiveDays),
      updatedAt: Math.max(local.updatedAt, remote.updatedAt),
    };
  }

  if (lDate === today && rDate === yesterday) {
    const currentStreak = remote.currentStreak + 1;
    return {
      userId,
      currentStreak,
      longestStreak: Math.max(
        remote.longestStreak,
        local.longestStreak,
        currentStreak
      ),
      lastActiveDate: today,
      totalActiveDays: Math.max(
        remote.totalActiveDays + 1,
        local.totalActiveDays
      ),
      updatedAt: Math.max(local.updatedAt, remote.updatedAt),
    };
  }

  if (rDate === today) {
    return {
      userId,
      currentStreak: remote.currentStreak,
      longestStreak: Math.max(
        remote.longestStreak,
        local.longestStreak,
        remote.currentStreak
      ),
      lastActiveDate: today,
      totalActiveDays: Math.max(remote.totalActiveDays, local.totalActiveDays),
      updatedAt: Math.max(local.updatedAt, remote.updatedAt),
    };
  }

  if (lDate === today) {
    return {
      userId,
      currentStreak: local.currentStreak,
      longestStreak: Math.max(
        remote.longestStreak,
        local.longestStreak,
        local.currentStreak
      ),
      lastActiveDate: today,
      totalActiveDays: Math.max(
        remote.totalActiveDays + 1,
        local.totalActiveDays
      ),
      updatedAt: Math.max(local.updatedAt, remote.updatedAt),
    };
  }

  const localTime = new Date(lDate).getTime();
  const remoteTime = new Date(rDate).getTime();
  if (remoteTime > localTime) {
    return {
      ...remote,
      userId,
      longestStreak: Math.max(remote.longestStreak, local.longestStreak),
      totalActiveDays: Math.max(remote.totalActiveDays, local.totalActiveDays),
      updatedAt: Math.max(local.updatedAt, remote.updatedAt),
    };
  }
  return {
    ...local,
    userId,
    longestStreak: Math.max(local.longestStreak, remote.longestStreak),
    totalActiveDays: Math.max(local.totalActiveDays, remote.totalActiveDays),
    updatedAt: Math.max(local.updatedAt, remote.updatedAt),
  };
}

export async function syncStreakFromSupabase(): Promise<void> {
  if (!supabase) return;

  const userId = getCurrentUserId();
  if (!userId) return;

  if (syncInFlight && syncInFlightUserId === userId) {
    return syncInFlight;
  }

  syncInFlightUserId = userId;
  const run = (async () => {
    try {
      const { data, error } = await supabase
        .from('user_streaks')
        .select('*')
        .eq('user_id', userId)
        .maybeSingle();

      if (error) {
        console.error('[streak] Supabase select failed:', error);
        return;
      }
      if (getCurrentUserId() !== userId) return;

      let local = loadStreak();
      if (local.userId && local.userId !== userId) {
        local = { ...DEFAULT_STREAK };
      }

      if (!data) {
        if (local.lastActiveDate) {
          const ok = await pushStreakToSupabase({ ...local, userId });
          if (ok) syncedForUserId = userId;
        } else {
          syncedForUserId = userId;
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

      const merged = mergeStreakData(local, remote, userId);
      saveStreak(merged);

      if (local.lastActiveDate) {
        const ok = await pushStreakToSupabase(merged);
        if (ok) syncedForUserId = userId;
      } else {
        syncedForUserId = userId;
      }
    } catch (err) {
      console.error('[streak] sync threw:', err);
    } finally {
      if (syncInFlightUserId === userId) {
        syncInFlight = null;
        syncInFlightUserId = null;
      }
    }
  })();

  syncInFlight = run;
  return run;
}