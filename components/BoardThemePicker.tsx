'use client';

import { useEffect, useState } from 'react';
import { Volume2, VolumeX } from 'lucide-react';
import {
  BOARD_THEMES,
  BOARD_THEME_EVENT,
  getBoardThemeId,
  setBoardThemeId,
} from '@/lib/board-themes';
import { isSoundMuted, setSoundMuted } from '@/lib/sound';

export default function BoardThemePicker() {
  const [themeId, setThemeId] = useState('sage');
  const [muted, setMuted] = useState(false);

  useEffect(() => {
    setThemeId(getBoardThemeId());
    setMuted(isSoundMuted());
    const onTheme = () => setThemeId(getBoardThemeId());
    window.addEventListener(BOARD_THEME_EVENT, onTheme);
    return () => window.removeEventListener(BOARD_THEME_EVENT, onTheme);
  }, []);

  return (
    <div className="rounded-xl border border-[#E3E0D7] bg-[#EAECE5] p-3">
      <div className="flex items-center justify-between gap-2">
        <span className="text-[11px] font-bold uppercase tracking-wider text-[#707970]">
          Board & sound
        </span>
        <button
          type="button"
          onClick={() => {
            const next = !muted;
            setMuted(next);
            setSoundMuted(next);
          }}
          aria-label={muted ? 'Unmute sounds' : 'Mute sounds'}
          className="inline-flex items-center gap-1 rounded-lg border border-[#E3E0D7] bg-white px-2 py-1 text-[11px] font-semibold text-[#303A34] hover:bg-[#F6F4EE]"
        >
          {muted ? <VolumeX size={13} /> : <Volume2 size={13} />}
          {muted ? 'Off' : 'On'}
        </button>
      </div>

      <div className="mt-2 flex flex-wrap gap-1.5">
        {BOARD_THEMES.map((t) => {
          const active = t.id === themeId;
          return (
            <button
              key={t.id}
              type="button"
              title={t.name}
              aria-label={`${t.name} board theme`}
              onClick={() => {
                setBoardThemeId(t.id);
                setThemeId(t.id);
              }}
              className={`grid h-7 w-7 grid-cols-2 overflow-hidden rounded-lg border-2 transition-transform hover:scale-105 ${
                active ? 'border-[#B96852]' : 'border-transparent'
              }`}
            >
              <span style={{ backgroundColor: t.light }} />
              <span style={{ backgroundColor: t.dark }} />
              <span style={{ backgroundColor: t.dark }} />
              <span style={{ backgroundColor: t.light }} />
            </button>
          );
        })}
      </div>
    </div>
  );
}