'use client';

import { useEffect, useState } from 'react';
import Link from 'next/link';
import { ArrowLeft } from 'lucide-react';
import Trainer from '@/components/Trainer';
import { loadCustomOpenings } from '@/lib/custom-openings';
import type { Opening } from '@/data/openings';

export default function CustomOpeningTrainer({
  openingId,
  focusLineId,
}: {
  openingId: string;
  focusLineId?: string;
}) {
  const [opening, setOpening] = useState<Opening | null | undefined>(undefined);

  useEffect(() => {
    const customs = loadCustomOpenings();
    const found = customs.find((o) => o.id === openingId) ?? null;
    setOpening(found);
  }, [openingId]);

  if (opening === undefined) {
    return (
      <main className="mx-auto max-w-[1160px] px-3 py-7 pb-10 text-[#707970] sm:px-6 sm:py-9">
        Loading custom opening…
      </main>
    );
  }

  if (!opening) {
    return (
      <main className="mx-auto max-w-[1160px] px-3 py-7 pb-10 sm:px-6 sm:py-9">
        <Link
          href="/"
          className="mb-2 inline-flex items-center gap-1.5 text-sm font-semibold text-[#707970] hover:text-[#303A34]"
        >
          <ArrowLeft size={15} />
          Openings
        </Link>
        <div className="mt-5 rounded-[14px] border border-dashed border-[#d6d2c7] bg-[#EAECE5] p-6 text-center text-sm text-[#707970]">
          Opening not found.{' '}
          <Link
            href="/custom"
            className="ml-2.5 inline-flex items-center justify-center rounded-[10px] border border-[#B96852] bg-[#B96852] px-3.5 py-2 text-sm font-semibold text-white hover:bg-[#A65340]"
          >
            Create custom opening
          </Link>
        </div>
      </main>
    );
  }

  const focus =
    focusLineId && opening.lines.some((l) => l.id === focusLineId)
      ? focusLineId
      : undefined;

  return (
    <main className="mx-auto max-w-[1160px] px-3 py-7 pb-10 sm:px-6 sm:py-9">
      <Trainer
        key={`${opening.id}:${focus ?? 'all'}`}
        opening={opening}
        focusLineId={focus}
      />
    </main>
  );
}