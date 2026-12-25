'use client';

import Link from 'next/link';
import { motion } from 'motion/react';
import { Layers, Play } from 'lucide-react';
import type { Opening } from '@/data/openings';

export type OpeningStats = {
  accuracy: number;
  practiced: number;
  completions: number;
  due: number;
};

export function OpeningCard({
  opening,
  stats,
  index = 0,
}: {
  opening: Opening;
  stats: OpeningStats;
  index?: number;
}) {
  const due = stats.due;
  const lineCount = opening.lines.length;

  let statusLabel = 'Not started';
  let statusClass = 'border-[#E3E0D7] bg-[#EAECE5] text-[#707970]';

  if (due > 0) {
    statusLabel = `${due} due`;
    statusClass = 'border-[#C66B62]/30 bg-[#C66B62]/10 text-[#9f4a42]';
  } else if (stats.practiced === 0) {
    statusLabel = 'New';
    statusClass = 'border-[#ded6e8] bg-[#efeaf4] text-[#5c5270]';
  } else if (stats.practiced >= lineCount && stats.accuracy >= 80) {
    statusLabel = 'Mastered';
    statusClass = 'border-[#829580]/40 bg-[#829580]/15 text-[#4f644d]';
  } else {
    statusLabel = 'In progress';
    statusClass = 'border-[#D8AD65]/50 bg-[#D8AD65]/15 text-[#8a6a2f]';
  }

  return (
    <motion.article
      className="flex flex-col gap-3 rounded-[14px] border border-[#E3E0D7] bg-white p-5 shadow-[0_2px_10px_rgba(48,58,52,0.05)] transition-colors hover:border-[#d6d2c7]"
      initial={{ opacity: 0, y: 14 }}
      animate={{ opacity: 1, y: 0 }}
      transition={{ delay: Math.min(index * 0.05, 0.3), duration: 0.25 }}
    >
      <div className="flex items-start justify-between gap-2.5">
        <div>
          <h3 className="text-base font-bold text-[#303A34]">{opening.name}</h3>
          <div className="mt-1 flex items-center gap-2 text-xs text-[#707970]">
            <span className="inline-flex items-center gap-1">
              <Layers size={12} />
              {lineCount} {lineCount === 1 ? 'line' : 'lines'}
            </span>
          </div>
        </div>

        <div className="flex flex-col items-end gap-1.5">
          <span
            className={`inline-flex items-center gap-1 rounded-full border px-2.5 py-0.5 text-[10px] font-bold uppercase tracking-wider ${
              opening.side === 'white'
                ? 'border-[#E3E0D7] bg-[#EAECE5] text-[#303A34]'
                : 'border-[#ded6e8] bg-[#efeaf4] text-[#5c5270]'
            }`}
          >
            {opening.side}
          </span>
          <span
            className={`inline-flex items-center gap-1 rounded-full border px-2.5 py-0.5 text-[10px] font-bold uppercase tracking-wider ${statusClass}`}
          >
            {statusLabel}
          </span>
        </div>
      </div>

      <div>
        <div className="mb-1.5 flex justify-between text-xs font-semibold text-[#707970]">
          <span>Accuracy</span>
          <span>{stats.accuracy}%</span>
        </div>
        <div className="h-2 overflow-hidden rounded-full border border-[#E3E0D7] bg-[#EAECE5]">
          <div
            className="h-full rounded-full bg-[#829580] transition-all duration-300"
            style={{ width: `${stats.accuracy}%` }}
          />
        </div>
      </div>

      <div className="flex justify-between gap-2.5 text-xs text-[#707970]">
        <span>
          {stats.practiced} / {lineCount} practiced
        </span>
        <span>{stats.completions} completions</span>
      </div>

      <div className="mt-1 flex gap-2.5">
        <Link
          href={`/train/${opening.id}`}
          className="inline-flex flex-1 items-center justify-center gap-2 whitespace-nowrap rounded-[10px] border border-[#B96852] bg-[#B96852] px-3.5 py-2.5 text-sm font-semibold text-white transition-colors hover:bg-[#A65340]"
        >
          <Play size={15} />
          Practice
        </Link>
        <Link
          href="/review"
          className="inline-flex items-center justify-center rounded-[10px] border border-[#E3E0D7] bg-transparent px-3.5 py-2.5 text-sm font-semibold text-[#303A34] transition-colors hover:bg-[#EAECE5]"
        >
          Review
        </Link>
      </div>
    </motion.article>
  );
}