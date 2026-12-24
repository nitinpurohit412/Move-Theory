import { supabase } from '@/lib/supabase';

export type LineProgress = {
  openingId: string;
  lineId: string;
  lineName: string;
  correctMoves: number;
  wrongMoves: number;
  completions: number;
  lastPracticed: number | null;

  // SRS
  dueDate: number | null;
  interval: number;
  ease: number;
  reps: number;
  lapses: number;
  lastReviewed: number | null;
};

export type Store = { lines: Record<string, LineProgress> };

type StoreEnvelope = {
  ownerId?: string | null;
  lines?: Record<string, Partial<LineProgress>>;
};

export const PROGRESS_EVENT = 'opening-trainer:progress';

const KEY = 'opening-trainer:progress:v1';
const DAY_MS = 24 * 60 * 60 * 1000;

let currentUserId: string | null = null;

export function setCurrentUserId(id: string | null) {
  currentUserId = id;
}

export function getCurrentUserId() {
  return currentUserId;
}

export function lineKey(openingId: string, lineId: string) {
  return `${openingId}::${lineId}`;
}

function normalizeLine(
  raw: Partial<LineProgress> | undefined,
  openingId: string,
  lineId: string
): LineProgress {
  const line: LineProgress = {
    openingId,
    lineId,
    lineName: raw?.lineName ?? lineId,
    correctMoves: raw?.correctMoves ?? 0,
    wrongMoves: raw?.wrongMoves ?? 0,
    completions: raw?.completions ?? 0,
    lastPracticed: raw?.lastPracticed ?? null,
    dueDate: raw?.dueDate ?? null,
    interval: raw?.interval ?? 0,
    ease: raw?.ease ?? 2.5,
    reps: raw?.reps ?? 0,
    lapses: raw?.lapses ?? 0,
    lastReviewed: raw?.lastReviewed ?? null,
  };

  if (line.dueDate == null) {
    const base = line.lastPracticed ?? Date.now();
    if (line.wrongMoves > 0) {
      line.interval = 0;
      line.dueDate = base;
    } else if (line.completions > 0) {
      line.interval = Math.max(1, line.interval);
      line.dueDate = base + line.interval * DAY_MS;
    }
  }

  return line;
}

export function loadStore(): Store {
  if (typeof window === 'undefined') return { lines: {} };

  try {
    const raw = window.localStorage.getItem(KEY);
    if (!raw) return { lines: {} };

    const parsed = JSON.parse(raw) as StoreEnvelope | null;
    if (!parsed?.lines) return { lines: {} };

    const owner = parsed.ownerId ?? null;

    // Strict ownership check: signed-in data never loads while signed out,
    // and signed-out/legacy data never loads for a signed-in user.
    // Anything that doesn't match is ignored; syncFromSupabase() then
    // rebuilds the store from the signed-in user's cloud rows.
    if (owner !== currentUserId) {
      return { lines: {} };
    }

    const lines: Record<string, LineProgress> = {};
    for (const [key, val] of Object.entries(parsed.lines)) {
      const [openingId, lineId] = key.split('::');
      lines[key] = normalizeLine(val, openingId ?? '', lineId ?? key);
    }

    return { lines };
  } catch {
    return { lines: {} };
  }
}

export function saveStore(store: Store) {
  if (typeof window === 'undefined') return;

  try {
    const envelope: StoreEnvelope = {
      ownerId: currentUserId,
      lines: store.lines,
    };
    window.localStorage.setItem(KEY, JSON.stringify(envelope));
    window.dispatchEvent(new Event(PROGRESS_EVENT));
  } catch {
    // ignore
  }
}

export function clearLocalProgress() {
  if (typeof window === 'undefined') return;

  try {
    window.localStorage.removeItem(KEY);
    window.dispatchEvent(new Event(PROGRESS_EVENT));
  } catch {
    // ignore
  }
}

export async function clearStore(): Promise<{ error: string | null }> {
  if (typeof window === 'undefined') return { error: null };

  // Resolve user ID even if module state hasn't caught up yet
  let userId = currentUserId;
  if (!userId && supabase) {
    const { data } = await supabase.auth.getUser();
    userId = data.user?.id ?? null;
  }

  if (supabase && userId) {
    try {
      const { error } = await supabase
        .from('line_progress')
        .delete()
        .eq('user_id', userId);

      if (error) {
        return { error: error.message };
      }
    } catch (e) {
      return {
        error: e instanceof Error ? e.message : 'Failed to delete cloud progress',
      };
    }
  }

  clearLocalProgress();
  return { error: null };
}

function ensureLine(
  store: Store,
  openingId: string,
  lineId: string,
  lineName: string
): LineProgress {
  const k = lineKey(openingId, lineId);
  let line = store.lines[k];

  if (!line) {
    line = normalizeLine(undefined, openingId, lineId);
    line.lineName = lineName || lineId;
    store.lines[k] = line;
  } else if (lineName) {
    line.lineName = lineName;
  }

  return line;
}

function scheduleFail(line: LineProgress, now: number) {
  line.interval = 0;
  line.ease = Math.max(1.3, line.ease - 0.2);
  line.lapses += 1;
  line.reps = 0;
  line.dueDate = now;
  line.lastReviewed = now;
  line.lastPracticed = now;
}

function scheduleSuccess(line: LineProgress, clean: boolean, now: number) {
  if (clean) {
    if (line.interval <= 0) {
      line.interval = 1;
    } else {
      line.interval = Math.min(
        180,
        Math.max(1, Math.round(line.interval * line.ease))
      );
    }
    line.ease = Math.min(3.0, line.ease + 0.05);
    line.reps += 1;
  } else {
    line.interval = 1;
    line.ease = Math.max(1.3, line.ease - 0.1);
    line.reps = 0;
  }

  line.dueDate = now + line.interval * DAY_MS;
  line.lastReviewed = now;
  line.lastPracticed = now;
}

export function recordMove(
  openingId: string,
  lineIds: string[],
  lineNameById: Record<string, string>,
  correct: boolean
) {
  if (!lineIds.length) return;

  const store = loadStore();
  const now = Date.now();
  const touched: string[] = [];

  for (const lineId of lineIds) {
    const line = ensureLine(
      store,
      openingId,
      lineId,
      lineNameById[lineId] ?? lineId
    );

    if (correct) {
      line.correctMoves += 1;
    } else {
      line.wrongMoves += 1;
      scheduleFail(line, now);
    }

    line.lastPracticed = now;
    touched.push(lineKey(openingId, lineId));
  }

  saveStore(store);

  if (currentUserId) {
    for (const key of touched) {
      const line = store.lines[key];
      if (line) void pushLineRow(line);
    }
  }
}

export function recordCompletion(
  openingId: string,
  lineId: string,
  lineName: string,
  clean: boolean
) {
  const store = loadStore();
  const now = Date.now();
  const line = ensureLine(store, openingId, lineId, lineName);

  line.completions += 1;
  scheduleSuccess(line, clean, now);

  saveStore(store);

  if (currentUserId) {
    const k = lineKey(openingId, lineId);
    const updated = store.lines[k];
    if (updated) void pushLineRow(updated);
  }
}

export function getOpeningStats(openingId: string, store: Store) {
  const lines = Object.values(store.lines).filter(
    (l) => l.openingId === openingId
  );
  let correct = 0;
  let wrong = 0;
  let completions = 0;
  let practiced = 0;

  for (const l of lines) {
    correct += l.correctMoves;
    wrong += l.wrongMoves;
    completions += l.completions;
    if (l.correctMoves + l.wrongMoves > 0) practiced += 1;
  }

  const total = correct + wrong;
  return {
    correct,
    wrong,
    completions,
    practiced,
    accuracy: total ? Math.round((correct / total) * 100) : 0,
  };
}

export function getGlobalStats(store: Store) {
  const lines = Object.values(store.lines);
  let correct = 0;
  let wrong = 0;
  let completions = 0;
  let practiced = 0;

  for (const l of lines) {
    correct += l.correctMoves;
    wrong += l.wrongMoves;
    completions += l.completions;
    if (l.correctMoves + l.wrongMoves > 0) practiced += 1;
  }

  const total = correct + wrong;
  return {
    correct,
    wrong,
    completions,
    practiced,
    accuracy: total ? Math.round((correct / total) * 100) : 0,
  };
}

export type SrsItem = LineProgress & {
  accuracy: number;
  totalMoves: number;
};

function withAccuracy(l: LineProgress): SrsItem {
  const totalMoves = l.correctMoves + l.wrongMoves;
  const accuracy = totalMoves
    ? Math.round((l.correctMoves / totalMoves) * 100)
    : 0;

  return { ...l, totalMoves, accuracy };
}

export function getDueItems(store: Store, now = Date.now()): SrsItem[] {
  return Object.values(store.lines)
    .map(withAccuracy)
    .filter((l) => l.dueDate != null && l.dueDate <= now)
    .sort(
      (a, b) =>
        (a.dueDate ?? 0) - (b.dueDate ?? 0) || a.accuracy - b.accuracy
    );
}

export function getUpcomingItems(store: Store, now = Date.now()): SrsItem[] {
  return Object.values(store.lines)
    .map(withAccuracy)
    .filter((l) => l.dueDate != null && l.dueDate > now && l.interval < 21)
    .sort((a, b) => (a.dueDate ?? 0) - (b.dueDate ?? 0));
}

export function getMasteredItems(store: Store, now = Date.now()): SrsItem[] {
  return Object.values(store.lines)
    .map(withAccuracy)
    .filter((l) => l.dueDate != null && l.dueDate > now && l.interval >= 21)
    .sort((a, b) => b.interval - a.interval);
}

export function getDueCount(store: Store): number {
  return getDueItems(store).length;
}

export function getOpeningDueCount(openingId: string, store: Store): number {
  const now = Date.now();
  return Object.values(store.lines).filter(
    (l) =>
      l.openingId === openingId && l.dueDate != null && l.dueDate <= now
  ).length;
}

/* -------- Supabase sync -------- */

type ProgressRow = {
  opening_id: string;
  line_id: string;
  line_name: string;
  correct_moves: number;
  wrong_moves: number;
  completions: number;
  interval: number;
  ease: number;
  reps: number;
  lapses: number;
  due_date: string | null;
  last_practiced: string | null;
  last_reviewed: string | null;
};

function lineToRow(line: LineProgress, userId: string) {
  return {
    user_id: userId,
    opening_id: line.openingId,
    line_id: line.lineId,
    line_name: line.lineName,
    correct_moves: line.correctMoves,
    wrong_moves: line.wrongMoves,
    completions: line.completions,
    interval: line.interval,
    ease: line.ease,
    reps: line.reps,
    lapses: line.lapses,
    due_date: line.dueDate ? new Date(line.dueDate).toISOString() : null,
    last_practiced: line.lastPracticed
      ? new Date(line.lastPracticed).toISOString()
      : null,
    last_reviewed: line.lastReviewed
      ? new Date(line.lastReviewed).toISOString()
      : null,
    updated_at: new Date().toISOString(),
  };
}

function rowToLine(row: ProgressRow): LineProgress {
  return {
    openingId: row.opening_id,
    lineId: row.line_id,
    lineName: row.line_name ?? row.line_id,
    correctMoves: row.correct_moves ?? 0,
    wrongMoves: row.wrong_moves ?? 0,
    completions: row.completions ?? 0,
    lastPracticed: row.last_practiced
      ? new Date(row.last_practiced).getTime()
      : null,
    dueDate: row.due_date ? new Date(row.due_date).getTime() : null,
    interval: row.interval ?? 0,
    ease: row.ease ?? 2.5,
    reps: row.reps ?? 0,
    lapses: row.lapses ?? 0,
    lastReviewed: row.last_reviewed
      ? new Date(row.last_reviewed).getTime()
      : null,
  };
}

async function pushLineRow(line: LineProgress) {
  if (!supabase || !currentUserId) return;

  try {
    await supabase.from('line_progress').upsert(lineToRow(line, currentUserId), {
      onConflict: 'user_id,opening_id,line_id',
    });
  } catch {
    // ignore network errors
  }
}

export async function syncFromSupabase(): Promise<void> {
  if (!supabase || !currentUserId) return;

  const userId = currentUserId;

  try {
    const { data, error } = await supabase
      .from('line_progress')
      .select('*')
      .eq('user_id', userId);

    if (error || !data) return;

    const store = loadStore();
    const remoteByKey = new Map<string, LineProgress>();

    for (const row of data as ProgressRow[]) {
      remoteByKey.set(lineKey(row.opening_id, row.line_id), rowToLine(row));
    }

    const allKeys = new Set<string>([
      ...Object.keys(store.lines),
      ...remoteByKey.keys(),
    ]);

    const toPushUp: LineProgress[] = [];

    for (const key of allKeys) {
      const local = store.lines[key];
      const remote = remoteByKey.get(key);

      if (local && remote) {
        const localTime = local.lastPracticed ?? 0;
        const remoteTime = remote.lastPracticed ?? 0;

        if (remoteTime > localTime) {
          store.lines[key] = remote;
        } else if (localTime > remoteTime) {
          toPushUp.push(local);
        }
      } else if (local) {
        toPushUp.push(local);
      } else if (remote) {
        store.lines[key] = remote;
      }
    }

    saveStore(store);

    if (toPushUp.length) {
      const payload = toPushUp.map((l) => lineToRow(l, userId));
      await supabase
        .from('line_progress')
        .upsert(payload, { onConflict: 'user_id,opening_id,line_id' });
    }
  } catch {
    // ignore network errors
  }
}