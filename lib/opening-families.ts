import type { Opening } from '@/data/openings';

/**
 * Extract the family name from an opening name.
 *   "Sicilian Defense: Najdorf Variation"  → "Sicilian Defense"
 *   "Sicilian Defence (Najdorf)"            → "Sicilian Defence"
 *   "London System"                          → "London System"
 */
export function getOpeningFamily(name: string): string {
  const cleaned = name.replace(/\s*\([^)]*\)/g, '').trim();
  const match = cleaned.match(/^([^:,]+)/);
  return (match?.[1] ?? cleaned).trim();
}

export function familyToSlug(family: string): string {
  return family
    .toLowerCase()
    .replace(/['’]/g, '')
    .replace(/[^a-z0-9]+/g, '-')
    .replace(/^-|-$/g, '');
}

export type OpeningFamily = {
  name: string;
  slug: string;
  openings: Opening[];
  /** Lowercased "familyName|openingName|openingName|..." for fast search. */
  searchText: string;
};

export type FamilyVariation = {
  openingId: string;
  openingName: string;
  lineId: string;
  lineName: string;
  side: 'white' | 'black';
};

export function groupIntoFamilies(openings: Opening[]): OpeningFamily[] {
  const map = new Map<string, Opening[]>();
  for (const o of openings) {
    const family = getOpeningFamily(o.name);
    const list = map.get(family);
    if (list) list.push(o);
    else map.set(family, [o]);
  }
  return Array.from(map.entries())
    .map(([name, list]) => ({
      name,
      slug: familyToSlug(name),
      openings: list,
      searchText: [
        name.toLowerCase(),
        ...list.map((o) => o.name.toLowerCase()),
      ].join('|'),
    }))
    .sort((a, b) => a.name.localeCompare(b.name));
}