"use client";

import Link from "next/link";
import { useEffect, useMemo, useState } from "react";
import { AnimatePresence, motion } from "motion/react";
import {
  AlertTriangle,
  CalendarClock,
  Clock,
  Play,
  RotateCcw,
  Sparkles,
  Trophy,
  X,
} from "lucide-react";
import { toast } from "sonner";

import { OPENINGS } from "@/data/openings";
import type { Opening } from "@/data/openings";
import {
  clearStore,
  getDueItems,
  getGlobalStats,
  getMasteredItems,
  getUpcomingItems,
  loadStore,
  PROGRESS_EVENT,
  type SrsItem,
  type Store,
} from "@/lib/storage";
import { CUSTOM_EVENT, loadCustomOpenings } from "@/lib/custom-openings";
import { ReviewSkeleton } from "@/components/Skeletons";

function dueText(item: SrsItem) {
  if (!item.dueDate) return "—";
  const diff = item.dueDate - Date.now();
  const days = Math.ceil(diff / 86400000);
  if (days <= 0) return "Due now";
  return `Due in ${days}d`;
}

function ItemCard({
  item,
  openingById,
  mode,
  index,
}: {
  item: SrsItem;
  openingById: Record<string, Opening>;
  mode: "due" | "upcoming" | "mastered";
  index: number;
}) {
  const op = openingById[item.openingId];

  return (
    <motion.div
      className="flex flex-wrap items-center justify-between gap-3.5 rounded-[14px] border border-[#E3E0D7] bg-white px-[17px] py-[15px] shadow-[0_2px_10px_rgba(48,58,52,0.05)]"
      initial={{ opacity: 0, y: 10 }}
      animate={{ opacity: 1, y: 0 }}
      transition={{ delay: Math.min(index * 0.03, 0.25) }}
    >
      <div className="flex min-w-[240px] flex-1 basis-[320px] flex-col gap-2">
        <div className="flex flex-wrap items-center gap-2 font-bold text-[#303A34]">
          <span>{item.lineName}</span>
          <span
            className={`inline-flex items-center gap-1 rounded-full border px-2.5 py-1 text-[11px] font-bold uppercase tracking-wider ${
              (op?.side ?? "white") === "white"
                ? "border-[#E3E0D7] bg-[#EAECE5] text-[#303A34]"
                : "border-[#ded6e8] bg-[#efeaf4] text-[#5c5270]"
            }`}
          >
            {op?.name ?? item.openingId}
          </span>
        </div>

        <div className="flex flex-wrap gap-3 text-xs text-[#707970]">
          <span>{item.accuracy}% accuracy</span>
          <span>{item.correctMoves} correct</span>
          <span>{item.wrongMoves} missed</span>
          <span>{item.completions} completions</span>
          <span>{item.interval}d interval</span>
          <span>{item.lapses} lapses</span>
          <span>{dueText(item)}</span>
        </div>

        <div className="h-2 overflow-hidden rounded-full border border-[#E3E0D7] bg-[#EAECE5]">
          <div
            className="h-full rounded-full bg-[#829580]"
            style={{ width: `${item.accuracy}%` }}
          />
        </div>
      </div>

      <div className="flex gap-2">
        <Link
          href={`/train/${item.openingId}?line=${item.lineId}`}
          className={`inline-flex items-center justify-center gap-2 whitespace-nowrap rounded-[10px] px-3.5 py-2.5 text-sm font-semibold transition-colors ${
            mode === "due"
              ? "border border-[#B96852] bg-[#B96852] text-white hover:bg-[#A65340]"
              : "border border-[#E3E0D7] bg-transparent text-[#303A34] hover:bg-[#EAECE5]"
          }`}
        >
          <Play size={14} />
          Practice
        </Link>
      </div>
    </motion.div>
  );
}

export default function ReviewPage() {
  const [store, setStore] = useState<Store | null>(null);
  const [customOpenings, setCustomOpenings] = useState<Opening[] | null>(null);

  const [showResetModal, setShowResetModal] = useState(false);
  const [resetting, setResetting] = useState(false);

  useEffect(() => {
    const refresh = () => {
      setStore(loadStore());
      setCustomOpenings(loadCustomOpenings());
    };

    refresh();

    window.addEventListener(PROGRESS_EVENT, refresh);
    window.addEventListener(CUSTOM_EVENT, refresh);
    window.addEventListener("storage", refresh);

    return () => {
      window.removeEventListener(PROGRESS_EVENT, refresh);
      window.removeEventListener(CUSTOM_EVENT, refresh);
      window.removeEventListener("storage", refresh);
    };
  }, []);

  useEffect(() => {
    if (!showResetModal) return;

    function onKeyDown(e: KeyboardEvent) {
      if (e.key === "Escape" && !resetting) {
        setShowResetModal(false);
      }
    }

    window.addEventListener("keydown", onKeyDown);
    return () => window.removeEventListener("keydown", onKeyDown);
  }, [showResetModal, resetting]);

  const openingById = useMemo(() => {
    const map: Record<string, Opening> = {};
    for (const o of OPENINGS) map[o.id] = o;
    if (customOpenings) {
      for (const o of customOpenings) map[o.id] = o;
    }
    return map;
  }, [customOpenings]);

  async function confirmReset() {
    if (resetting) return;

    setResetting(true);
    const res = await clearStore();
    setResetting(false);
    setShowResetModal(false);

    if (res.error) {
      toast.error("Could not reset progress", {
        description: res.error,
      });
      return;
    }

    setStore(loadStore());
    toast.success("All progress reset");
  }

  const pageHead = (
    <div className="mb-6 flex flex-wrap items-end justify-between gap-4">
      <div>
        <h1 className="text-3xl font-bold tracking-tight text-[#303A34] sm:text-4xl">
          Review
        </h1>
        <p className="mt-2 max-w-[620px] text-[15px] text-[#707970]">
          Spaced repetition decides what to drill today. Clean runs push lines
          further out; mistakes bring them straight back.
        </p>
      </div>

      <button
        className="inline-flex items-center justify-center gap-2 whitespace-nowrap rounded-[10px] border border-[#C66B62]/35 bg-[#C66B62]/5 px-3.5 py-2.5 text-sm font-semibold text-[#C66B62] transition-colors hover:border-[#C66B62]/50 hover:bg-[#C66B62]/10 disabled:cursor-not-allowed disabled:opacity-50"
        onClick={() => setShowResetModal(true)}
        disabled={resetting}
      >
        <RotateCcw size={15} />
        Reset progress
      </button>
    </div>
  );

  if (!store || !customOpenings) {
    return (
      <main className="mx-auto max-w-[1160px] px-6 py-9 pb-22">
        {pageHead}
        <ReviewSkeleton />
      </main>
    );
  }

  const progressStore = store;
  const customList = customOpenings;
  const allOpenings = [...OPENINGS, ...customList];

  const global = getGlobalStats(progressStore);
  const dueItems = getDueItems(progressStore);
  const upcomingItems = getUpcomingItems(progressStore);
  const masteredItems = getMasteredItems(progressStore);

  const practicedKeys = new Set(
    Object.values(progressStore.lines)
      .filter((l) => l.correctMoves + l.wrongMoves > 0)
      .map((l) => `${l.openingId}::${l.lineId}`),
  );

  const suggestions: {
    openingId: string;
    openingName: string;
    lineId: string;
    lineName: string;
    side: "white" | "black";
  }[] = [];

  for (const opening of allOpenings) {
    for (const line of opening.lines) {
      const key = `${opening.id}::${line.id}`;
      if (!practicedKeys.has(key)) {
        suggestions.push({
          openingId: opening.id,
          openingName: opening.name,
          lineId: line.id,
          lineName: line.name,
          side: opening.side,
        });
      }
    }
  }

  return (
    <main className="mx-auto max-w-[1160px] px-6 py-9 pb-22">
      {pageHead}

      <div className="my-2 grid grid-cols-2 gap-3.5 md:grid-cols-4">
        <div className="rounded-[14px] border border-[#E3E0D7] bg-white p-[18px] shadow-[0_2px_10px_rgba(48,58,52,0.05)]">
          <div className="text-[28px] font-bold leading-tight text-[#303A34]">
            {global.accuracy}%
          </div>
          <div className="mt-1.5 text-[11px] font-semibold uppercase tracking-wider text-[#707970]">
            Overall accuracy
          </div>
        </div>
        <div className="rounded-[14px] border border-[#E3E0D7] bg-white p-[18px] shadow-[0_2px_10px_rgba(48,58,52,0.05)]">
          <div className="text-[28px] font-bold leading-tight text-[#303A34]">
            {global.completions}
          </div>
          <div className="mt-1.5 text-[11px] font-semibold uppercase tracking-wider text-[#707970]">
            Lines completed
          </div>
        </div>
        <div className="rounded-[14px] border border-[#E3E0D7] bg-white p-[18px] shadow-[0_2px_10px_rgba(48,58,52,0.05)]">
          <div className="text-[28px] font-bold leading-tight text-[#303A34]">
            {global.practiced}
          </div>
          <div className="mt-1.5 text-[11px] font-semibold uppercase tracking-wider text-[#707970]">
            Lines practiced
          </div>
        </div>
        <div className="rounded-[14px] border border-[#E3E0D7] bg-white p-[18px] shadow-[0_2px_10px_rgba(48,58,52,0.05)]">
          <div className="text-[28px] font-bold leading-tight text-[#303A34]">
            {global.wrong}
          </div>
          <div className="mt-1.5 text-[11px] font-semibold uppercase tracking-wider text-[#707970]">
            Mistakes logged
          </div>
        </div>
      </div>

      <h2 className="mt-8 mb-3.5 flex items-center gap-2 text-[19px] font-bold text-[#303A34]">
        <Clock size={18} color="#5c5270" />
        Due today ({dueItems.length})
      </h2>
      {dueItems.length === 0 ? (
        <div className="rounded-[14px] border border-dashed border-[#d6d2c7] bg-[#EAECE5] p-6 text-center text-sm text-[#707970]">
          Nothing due right now. Complete a line or make a mistake to schedule
          the next review.
        </div>
      ) : (
        <div className="flex flex-col gap-2.5">
          {dueItems.map((item, i) => (
            <ItemCard
              key={`${item.openingId}::${item.lineId}`}
              item={item}
              openingById={openingById}
              mode="due"
              index={i}
            />
          ))}
        </div>
      )}

      <h2 className="mt-8 mb-3.5 flex items-center gap-2 text-[19px] font-bold text-[#303A34]">
        <CalendarClock size={18} color="#B0A5C5" />
        Upcoming ({upcomingItems.length})
      </h2>
      {upcomingItems.length === 0 ? (
        <div className="rounded-[14px] border border-dashed border-[#d6d2c7] bg-[#EAECE5] p-6 text-center text-sm text-[#707970]">
          No upcoming reviews yet. Complete a line to schedule one.
        </div>
      ) : (
        <div className="flex flex-col gap-2.5">
          {upcomingItems.map((item, i) => (
            <ItemCard
              key={`${item.openingId}::${item.lineId}`}
              item={item}
              openingById={openingById}
              mode="upcoming"
              index={i}
            />
          ))}
        </div>
      )}

      <h2 className="mt-8 mb-3.5 flex items-center gap-2 text-[19px] font-bold text-[#303A34]">
        <Trophy size={18} color="#D8AD65" />
        Mastered ({masteredItems.length})
      </h2>
      {masteredItems.length === 0 ? (
        <div className="rounded-[14px] border border-dashed border-[#d6d2c7] bg-[#EAECE5] p-6 text-center text-sm text-[#707970]">
          No mastered lines yet. Keep getting clean runs and intervals will
          grow.
        </div>
      ) : (
        <div className="flex flex-col gap-2.5">
          {masteredItems.map((item, i) => (
            <ItemCard
              key={`${item.openingId}::${item.lineId}`}
              item={item}
              openingById={openingById}
              mode="mastered"
              index={i}
            />
          ))}
        </div>
      )}

      <h2 className="mt-8 mb-3.5 flex items-center gap-2 text-[19px] font-bold text-[#303A34]">
        <Sparkles size={18} color="#829580" />
        Next up ({suggestions.length})
      </h2>
      {suggestions.length === 0 ? (
        <div className="rounded-[14px] border border-dashed border-[#d6d2c7] bg-[#EAECE5] p-6 text-center text-sm text-[#707970]">
          You’ve practiced every line at least once. Nice work.
        </div>
      ) : (
        <div className="grid grid-cols-1 gap-3 sm:grid-cols-2 lg:grid-cols-3">
          {suggestions.map((s, i) => (
            <motion.div
              key={`${s.openingId}::${s.lineId}`}
              className="flex flex-col gap-1.5 rounded-[14px] border border-[#E3E0D7] bg-white px-4 py-3.5 shadow-[0_2px_10px_rgba(48,58,52,0.05)]"
              initial={{ opacity: 0, y: 10 }}
              animate={{ opacity: 1, y: 0 }}
              transition={{ delay: Math.min(i * 0.03, 0.25) }}
            >
              <div className="text-sm font-bold text-[#303A34]">
                {s.lineName}
              </div>
              <div className="text-xs text-[#707970]">
                {s.openingName} · {s.side}
              </div>
              <Link
                href={`/train/${s.openingId}?line=${s.lineId}`}
                className="mt-1.5 inline-flex items-center justify-center gap-2 rounded-[10px] border border-[#E3E0D7] bg-transparent px-3.5 py-2 text-sm font-semibold text-[#303A34] transition-colors hover:bg-[#EAECE5]"
              >
                <Play size={14} />
                Practice line
              </Link>
            </motion.div>
          ))}
        </div>
      )}

      {/* Reset confirmation modal */}
      <AnimatePresence>
        {showResetModal && (
          <motion.div
            className="fixed inset-0 z-50 flex items-center justify-center bg-[#1a1f1b]/50 px-4 backdrop-blur-sm"
            initial={{ opacity: 0 }}
            animate={{ opacity: 1 }}
            exit={{ opacity: 0 }}
            onClick={() => {
              if (!resetting) setShowResetModal(false);
            }}
          >
            <motion.div
              role="dialog"
              aria-modal="true"
              aria-labelledby="reset-modal-title"
              className="relative w-full max-w-[420px] rounded-[18px] border border-[#E3E0D7] bg-white p-6 shadow-[0_20px_50px_rgba(48,58,52,0.2)]"
              initial={{ opacity: 0, scale: 0.95, y: 12 }}
              animate={{ opacity: 1, scale: 1, y: 0 }}
              exit={{ opacity: 0, scale: 0.95, y: 12 }}
              transition={{ duration: 0.2 }}
              onClick={(e) => e.stopPropagation()}
            >
              <button
                type="button"
                onClick={() => {
                  if (!resetting) setShowResetModal(false);
                }}
                disabled={resetting}
                className="absolute top-4 right-4 grid place-items-center rounded-lg p-1.5 text-[#707970] transition-colors hover:bg-[#EAECE5] hover:text-[#303A34] disabled:opacity-40"
                aria-label="Close"
              >
                <X size={17} />
              </button>

              <div className="mb-4 flex items-center gap-3">
                <div className="grid h-11 w-11 shrink-0 place-items-center rounded-xl bg-[#C66B62]/12 text-[#C66B62]">
                  <AlertTriangle size={22} />
                </div>
                <div>
                  <h2
                    id="reset-modal-title"
                    className="text-lg font-bold text-[#303A34]"
                  >
                    Reset all progress?
                  </h2>
                  <p className="text-xs text-[#707970]">
                    This action cannot be undone.
                  </p>
                </div>
              </div>

              <p className="mb-6 text-sm leading-relaxed text-[#707970]">
                This will permanently delete your accuracy stats, mistake
                counts, and spaced repetition schedule from this device and your
                synced account. Your custom openings will not be affected.
              </p>

              <div className="flex flex-wrap justify-end gap-2.5">
                <button
                  type="button"
                  onClick={() => setShowResetModal(false)}
                  disabled={resetting}
                  className="inline-flex items-center justify-center rounded-[10px] border border-[#E3E0D7] bg-white px-4 py-2.5 text-sm font-semibold text-[#303A34] transition-colors hover:bg-[#EAECE5] disabled:cursor-not-allowed disabled:opacity-50"
                >
                  Cancel
                </button>

                <button
                  type="button"
                  onClick={confirmReset}
                  disabled={resetting}
                  className="inline-flex items-center justify-center gap-2 rounded-[10px] border border-[#C66B62] bg-[#C66B62] px-4 py-2.5 text-sm font-semibold text-white shadow-[0_6px_16px_rgba(198,107,98,0.28)] transition-colors hover:border-[#b25a51] hover:bg-[#b25a51] disabled:cursor-not-allowed disabled:opacity-50"
                >
                  <RotateCcw size={15} />
                  {resetting ? "Resetting…" : "Yes, reset progress"}
                </button>
              </div>
            </motion.div>
          </motion.div>
        )}
      </AnimatePresence>
    </main>
  );
}
