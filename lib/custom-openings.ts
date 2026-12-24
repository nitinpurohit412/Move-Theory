import type { Opening, OpeningLine } from '@/data/openings';

export const CUSTOM_EVENT = 'opening-trainer:custom';
const KEY = 'opening-trainer:custom:v1';

export function loadCustomOpenings(): Opening[] {
  if (typeof window === 'undefined') return [];

  try {
    const raw = window.localStorage.getItem(KEY);
    if (!raw) return [];

    const parsed = JSON.parse(raw);
    if (!Array.isArray(parsed)) return [];

    const result: Opening[] = [];

    for (const rawItem of parsed) {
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
    window.localStorage.setItem(KEY, JSON.stringify(list));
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