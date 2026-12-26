// lib/board-themes.ts
export type BoardTheme = {
  id: string;
  name: string;
  dark: string;
  light: string;
};

export const BOARD_THEMES: BoardTheme[] = [
  { id: 'sage', name: 'Sage', dark: '#929d91', light: '#f0e9dc' },
  { id: 'classic', name: 'Classic Green', dark: '#769656', light: '#eeeed2' },
  { id: 'walnut', name: 'Walnut', dark: '#b58863', light: '#f0d9b5' },
  { id: 'ocean', name: 'Ocean', dark: '#4b7399', light: '#eae9d2' },
  { id: 'slate', name: 'Slate', dark: '#64748b', light: '#e2e8f0' },
  { id: 'berry', name: 'Berry', dark: '#8b5e83', light: '#efe4e8' },
];

const KEY = 'move-theory:board-theme';
export const BOARD_THEME_EVENT = 'move-theory:board-theme';

export function getBoardThemeId(): string {
  if (typeof window === 'undefined') return 'sage';
  try {
    return window.localStorage.getItem(KEY) || 'sage';
  } catch {
    return 'sage';
  }
}

export function setBoardThemeId(id: string) {
  if (typeof window === 'undefined') return;
  try {
    window.localStorage.setItem(KEY, id);
    window.dispatchEvent(new Event(BOARD_THEME_EVENT));
  } catch {
    // ignore
  }
}

export function getBoardTheme(id?: string): BoardTheme {
  const target = id ?? getBoardThemeId();
  return BOARD_THEMES.find((t) => t.id === target) ?? BOARD_THEMES[0];
}