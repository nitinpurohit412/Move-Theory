import type { Opening, OpeningLine } from '@/data/openings';
import { getCurrentUserId } from '@/lib/storage';

export const CUSTOM_EVENT = 'opening-trainer:custom';
const KEY = 'opening-trainer:custom:v1';

type CustomEnvelope = {
  ownerId?: string | null;
  items?: unknown[];
};

export function loadCustomOpenings(): Opening[] {
  if (typeof window === 'undefined') return [];

  try {
    const raw = window.localStorage.getItem(KEY);
    if (!raw) return [];

    const parsed = JSON.parse(raw) as CustomEnvelope | unknown[];

    let items: unknown[];
    let owner: string | null;

    if (Array.isArray(parsed)) {
      // Legacy untagged array (pre-fix data) — treat as anonymous.
      items = parsed;
      owner = null;
    } else if (
      parsed &&
      typeof parsed === 'object' &&
      Array.isArray((parsed as CustomEnvelope).items)
    ) {
      items = (parsed as CustomEnvelope).items!;
      owner = (parsed as CustomEnvelope).ownerId ?? null;
    } else {
      return [];
    }

    // Strict ownership check — prevents cross-user leakage.
    // Signed-in data never loads while signed out, and data tagged for a
    // different user never loads for the current user.
    if (owner !== getCurrentUserId()) {
      return [];
    }

    const result: Opening[] = [];

    for (const rawItem of items) {
      if (!rawItem || typeof rawItem !== 'object') continue;
      const item = rawItem as Record<string, unknown>;

      if (typeof item.id !== 'string' || typeof item.name !== 'string') continue;
      if (item.side !== 'white' && item.side !== 'black') continue;
      if (!Array.isArray(item.lines)) continue;

      const lines: OpeningLine[] = [];

      for (const rawLine of item.lines) {
        if (!rawLine || typeof rawLine !== 'object') continue;
        const l = rawLine as Record<string, unknown>;

        if (typeof l.id !== 'string' || typeof l.name !== 'string') continue;
        if (!Array.isArray(l.moves) || !l.moves.every((m) => typeof m === 'string')) {
          continue;
        }

        lines.push({
          id: l.id,
          name: l.name,
          idea: typeof l.idea === 'string' ? l.idea : '',
          moves: l.moves as string[],
          notes:
            l.notes && typeof l.notes === 'object'
              ? (l.notes as Record<number, string>)
              : undefined,
        });
      }

      if (!lines.length) continue;

      result.push({
        id: item.id,
        name: item.name,
        side: item.side as 'white' | 'black',
        description: typeof item.description === 'string' ? item.description : '',
        lines,
      });
    }

    return result;
  } catch {
    return [];
  }
}

export function saveCustomOpenings(list: Opening[]) {
  if (typeof window === 'undefined') return;

  try {
    const envelope: CustomEnvelope = {
      ownerId: getCurrentUserId(),
      items: list,
    };
    window.localStorage.setItem(KEY, JSON.stringify(envelope));
    window.dispatchEvent(new Event(CUSTOM_EVENT));
  } catch {
    // ignore quota/private-mode errors
  }
}

export function addCustomOpening(opening: Opening) {
  const list = loadCustomOpenings();
  list.unshift(opening);
  saveCustomOpenings(list);
}

export function deleteCustomOpening(id: string) {
  const list = loadCustomOpenings().filter((o) => o.id !== id);
  saveCustomOpenings(list);
}

/**
 * Remove the local custom-openings key entirely. Exported for a potential
 * "reset my data" action — NOT called from AuthProvider, because there is no
 * cloud copy of custom openings to restore from, so clearing on sign-out would
 * permanently lose the user's data.
 */
export function clearLocalCustomOpenings() {
  if (typeof window === 'undefined') return;

  try {
    window.localStorage.removeItem(KEY);
    window.dispatchEvent(new Event(CUSTOM_EVENT));
  } catch {
    // ignore
  }
}