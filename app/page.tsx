"use client";

import Link from "next/link";
import { useEffect, useMemo, useState } from "react";
import { motion } from "motion/react";
import {
  ArrowRight,
  BookOpen,
  BrainCircuit,
  Clock,
  Layers,
  Play,
  Plus,
  Sparkles,
  Target,
} from "lucide-react";

import { OPENINGS } from "@/data/openings";
import type { Opening } from "@/data/openings";
import {
  getDueCount,
  getDueItems,
  getGlobalStats,
  loadStore,
  PROGRESS_EVENT,
  type Store,
} from "@/lib/storage";
import { CUSTOM_EVENT, loadCustomOpenings } from "@/lib/custom-openings";
import { useAuth } from "@/components/AuthProvider";
import { HomeSkeleton } from "@/components/Skeletons";
import StreakBadge from "@/components/StreakBadge";

function cleanVariationName(openingName: string, lineName: string) {
  let text = lineName.trim();

  text = text.replace(/\s*\([^)]*(?:\d|\.\.\.)[^)]*\)/g, "");

  text = text
    .replace(/^main line\s+vs\s+.*$/i, "Main line")
    .replace(
      /^vs\s+early\s+\.\.\.[a-z0-9]+\s+and\s+\.\.\.[a-z0-9]+$/i,
      "Early pawn break",
    )
    .replace(/^vs\s+king'?s indian setup.*$/i, "King's Indian setup")
    .replace(/^vs\s+\.\.\.n[f|c]6\s*\(quiet setup\)$/i, "Quiet setup")
    .replace(/^vs\s+\.\.\.be7\s*\(hungarian setup\)$/i, "Hungarian setup")
    .replace(/^vs\s+2\.nc3$/i, "Two Knights variation")
    .replace(/^vs\s+.*$/i, "Standard variation")
    .replace(/\s*\d+\.[a-z0-9+#=]+(\s+[a-z0-9+#=]+)?/gi, "")
    .replace(/\bvs\b/gi, "")
    .replace(/\s+/g, " ")
    .trim();

  if (
    !text ||
    text.toLowerCase() === openingName.toLowerCase() ||
    text.toLowerCase().replace(/[^a-z0-9]/g, "") ===
      openingName.toLowerCase().replace(/[^a-z0-9]/g, "")
  ) {
    return "Main variation";
  }

  return text;
}

export default function HomePage() {
  const { displayName } = useAuth();
  const [mounted, setMounted] = useState(false);
  const [store, setStore] = useState<Store | null>(null);
  const [customOpenings, setCustomOpenings] = useState<Opening[] | null>(null);

  useEffect(() => {
    setMounted(true);
  }, []);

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

  // ---- All useMemo hooks MUST come before any early return. ----

  const nextDrill = useMemo(() => {
    if (!store || !customOpenings) return null;

    const allOpenings: Opening[] = [...OPENINGS, ...customOpenings];
    const dueItems = getDueItems(store);

    const practicedKeys = new Set(
      Object.values(store.lines)
        .filter((l) => l.correctMoves + l.wrongMoves > 0)
        .map((l) => `${l.openingId}::${l.lineId}`),
    );

    if (dueItems.length > 0) {
      const weakestDue = [...dueItems].sort(
        (a, b) => a.accuracy - b.accuracy,
      )[0];
      const op = allOpenings.find((o) => o.id === weakestDue.openingId);
      const line = op?.lines.find((l) => l.id === weakestDue.lineId);
      if (op && line) {
        return {
          openingId: op.id,
          openingName: op.name,
          lineId: line.id,
          lineName: line.name,
          variation: cleanVariationName(op.name, line.name),
          side: op.side,
          reason: "Due for review",
          accuracy: weakestDue.accuracy,
        };
      }
    }

    for (const opening of allOpenings) {
      for (const line of opening.lines) {
        const key = `${opening.id}::${line.id}`;
        if (!practicedKeys.has(key)) {
          return {
            openingId: opening.id,
            openingName: opening.name,
            lineId: line.id,
            lineName: line.name,
            variation: cleanVariationName(opening.name, line.name),
            side: opening.side,
            reason: "New line to learn",
            accuracy: null,
          };
        }
      }
    }

    const allPracticed = Object.values(store.lines)
      .filter((l) => l.correctMoves + l.wrongMoves > 0)
      .map((l) => ({
        ...l,
        accuracy:
          l.correctMoves + l.wrongMoves > 0
            ? Math.round(
                (l.correctMoves / (l.correctMoves + l.wrongMoves)) * 100,
              )
            : 0,
      }))
      .sort((a, b) => a.accuracy - b.accuracy);

    if (allPracticed.length > 0) {
      const weakest = allPracticed[0];
      const op = allOpenings.find((o) => o.id === weakest.openingId);
      const line = op?.lines.find((l) => l.id === weakest.lineId);
      if (op && line) {
        return {
          openingId: op.id,
          openingName: op.name,
          lineId: line.id,
          lineName: line.name,
          variation: cleanVariationName(op.name, line.name),
          side: op.side,
          reason: "Needs sharpening",
          accuracy: weakest.accuracy,
        };
      }
    }

    return null;
  }, [store, customOpenings]);

  // Precompute per-opening stats in one O(M) pass instead of calling
  // getOpeningStats / getOpeningDueCount per card (which is O(N×M) per render).
  // Handles `store === null` internally so this hook can sit before the
  // early return below.
  const statsByOpening = useMemo(() => {
    if (!store) return {};

    const acc: Record<
      string,
      {
        correct: number;
        wrong: number;
        completions: number;
        practiced: number;
        due: number;
      }
    > = {};
    const now = Date.now();

    for (const line of Object.values(store.lines)) {
      const s = (acc[line.openingId] ??= {
        correct: 0,
        wrong: 0,
        completions: 0,
        practiced: 0,
        due: 0,
      });
      s.correct += line.correctMoves;
      s.wrong += line.wrongMoves;
      s.completions += line.completions;
      if (line.correctMoves + line.wrongMoves > 0) s.practiced += 1;
      if (line.dueDate != null && line.dueDate <= now) s.due += 1;
    }

    const map: Record<
      string,
      { accuracy: number; practiced: number; completions: number; due: number }
    > = {};
    for (const [id, s] of Object.entries(acc)) {
      const total = s.correct + s.wrong;
      map[id] = {
        accuracy: total ? Math.round((s.correct / total) * 100) : 0,
        practiced: s.practiced,
        completions: s.completions,
        due: s.due,
      };
    }
    return map;
  }, [store]);

  const global = useMemo(
    () =>
      store
        ? getGlobalStats(store)
        : { accuracy: 0, completions: 0, practiced: 0, wrong: 0, correct: 0 },
    [store],
  );

  const dueTotal = useMemo(() => (store ? getDueCount(store) : 0), [store]);

  const allOpenings = useMemo<Opening[]>(
    () => [...OPENINGS, ...(customOpenings ?? [])],
    [customOpenings],
  );

  const totalLines = useMemo(
    () => allOpenings.reduce((sum, o) => sum + o.lines.length, 0),
    [allOpenings],
  );

  // ---- End of hooks. Early return for loading state is now safe. ----

  const playerName = mounted ? (displayName ?? "player") : "player";

  const pageHead = (
    <div className="mb-6 flex flex-wrap items-end justify-between gap-4">
      <div>
        <h1 className="text-3xl font-bold tracking-tight text-[#303A34] sm:text-4xl">
          Move Theory
        </h1>
        <p className="mt-2 max-w-[620px] text-[15px] text-[#707970]">
          Welcome back,{" "}
          <span className="font-semibold text-[#B96852]">{playerName}</span>.
          Master your repertoire with move-by-move explanations and spaced
          repetition.
        </p>
      </div>

      <Link
        href="/review"
        className="inline-flex items-center justify-center gap-2 whitespace-nowrap rounded-[10px] border border-[#E3E0D7] bg-transparent px-3.5 py-2.5 text-sm font-semibold text-[#303A34] transition-colors hover:bg-[#EAECE5]"
      >
        <BrainCircuit size={16} />
        Open review queue
      </Link>
    </div>
  );

  if (!store || !customOpenings) {
    return (
      <main className="mx-auto max-w-[1160px] px-3 py-7 pb-10 sm:px-6 sm:py-9">
        {pageHead}
        <HomeSkeleton />
      </main>
    );
  }

  const progressStore = store;
  const customList = customOpenings;

  function renderOpeningCard(opening: Opening, index: number) {
    const stats =
      statsByOpening[opening.id] ?? {
        accuracy: 0,
        practiced: 0,
        completions: 0,
        due: 0,
      };
    const due = stats.due;
    const lineCount = opening.lines.length;

    let statusLabel = "Not started";
    let statusClass = "border-[#E3E0D7] bg-[#EAECE5] text-[#707970]";

    if (due > 0) {
      statusLabel = `${due} due`;
      statusClass = "border-[#C66B62]/30 bg-[#C66B62]/10 text-[#9f4a42]";
    } else if (stats.practiced === 0) {
      statusLabel = "New";
      statusClass = "border-[#ded6e8] bg-[#efeaf4] text-[#5c5270]";
    } else if (stats.practiced >= lineCount && stats.accuracy >= 80) {
      statusLabel = "Mastered";
      statusClass = "border-[#829580]/40 bg-[#829580]/15 text-[#4f644d]";
    } else {
      statusLabel = "In progress";
      statusClass = "border-[#D8AD65]/50 bg-[#D8AD65]/15 text-[#8a6a2f]";
    }

    return (
      <motion.article
        key={opening.id}
        className="flex flex-col gap-3 rounded-[14px] border border-[#E3E0D7] bg-white p-5 shadow-[0_2px_10px_rgba(48,58,52,0.05)] transition-colors hover:border-[#d6d2c7]"
        initial={{ opacity: 0, y: 14 }}
        animate={{ opacity: 1, y: 0 }}
        transition={{ delay: Math.min(index * 0.05, 0.3), duration: 0.25 }}
      >
        <div className="flex items-start justify-between gap-2.5">
          <div>
            <h3 className="text-base font-bold text-[#303A34]">
              {opening.name}
            </h3>
            <div className="mt-1 flex items-center gap-2 text-xs text-[#707970]">
              <span className="inline-flex items-center gap-1">
                <Layers size={12} />
                {lineCount} {lineCount === 1 ? "line" : "lines"}
              </span>
            </div>
          </div>

          <div className="flex flex-col items-end gap-1.5">
            <span
              className={`inline-flex items-center gap-1 rounded-full border px-2.5 py-0.5 text-[10px] font-bold uppercase tracking-wider ${
                opening.side === "white"
                  ? "border-[#E3E0D7] bg-[#EAECE5] text-[#303A34]"
                  : "border-[#ded6e8] bg-[#efeaf4] text-[#5c5270]"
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

  return (
    <main className="mx-auto max-w-[1160px] px-3 py-7 pb-10 sm:px-6 sm:py-9">
      {pageHead}

      {dueTotal > 0 && (
        <motion.div
          initial={{ opacity: 0, y: -8 }}
          animate={{ opacity: 1, y: 0 }}
          className="mb-5 flex flex-wrap items-center justify-between gap-3.5 rounded-[14px] border border-[#E3E0D7] bg-[#EAECE5] px-5 py-4 text-[#303A34]"
        >
          <span className="flex items-center gap-2">
            <span className="grid h-7 w-7 place-items-center rounded-lg bg-[#B0A5C5]/20 text-[#5c5270]">
              <Clock size={15} />
            </span>
            <span>
              <strong>{dueTotal}</strong> line{dueTotal === 1 ? "" : "s"} due
              for review today.
            </span>
          </span>
          <Link
            href="/review"
            className="inline-flex items-center justify-center gap-2 whitespace-nowrap rounded-[10px] border border-[#B96852] bg-[#B96852] px-3.5 py-2.5 text-sm font-semibold text-white transition-colors hover:bg-[#A65340]"
          >
            <Play size={15} />
            Review now
          </Link>
        </motion.div>
      )}

      <div className="my-2 grid grid-cols-2 gap-3.5 md:grid-cols-4">
        <motion.div
          className="rounded-[14px] border border-[#E3E0D7] bg-white p-[18px] shadow-[0_2px_10px_rgba(48,58,52,0.05)]"
          initial={{ opacity: 0, y: 10 }}
          animate={{ opacity: 1, y: 0 }}
          transition={{ delay: 0.02 }}
        >
          <div className="text-[28px] font-bold leading-tight tracking-tight text-[#303A34]">
            {global.accuracy}%
          </div>
          <div className="mt-1.5 text-[11px] font-semibold uppercase tracking-wider text-[#707970]">
            Overall accuracy
          </div>
        </motion.div>

        <motion.div
          className="rounded-[14px] border border-[#E3E0D7] bg-white p-[18px] shadow-[0_2px_10px_rgba(48,58,52,0.05)]"
          initial={{ opacity: 0, y: 10 }}
          animate={{ opacity: 1, y: 0 }}
          transition={{ delay: 0.06 }}
        >
          <div className="text-[28px] font-bold leading-tight tracking-tight text-[#303A34]">
            {global.completions}
          </div>
          <div className="mt-1.5 text-[11px] font-semibold uppercase tracking-wider text-[#707970]">
            Lines completed
          </div>
        </motion.div>

        <motion.div
          className="rounded-[14px] border border-[#E3E0D7] bg-white p-[18px] shadow-[0_2px_10px_rgba(48,58,52,0.05)]"
          initial={{ opacity: 0, y: 10 }}
          animate={{ opacity: 1, y: 0 }}
          transition={{ delay: 0.1 }}
        >
          <div className="text-[28px] font-bold leading-tight tracking-tight text-[#303A34]">
            {global.practiced} / {totalLines}
          </div>
          <div className="mt-1.5 text-[11px] font-semibold uppercase tracking-wider text-[#707970]">
            Lines practiced
          </div>
        </motion.div>

        <motion.div
          className="rounded-[14px] border border-[#E3E0D7] bg-white p-[18px] shadow-[0_2px_10px_rgba(48,58,52,0.05)]"
          initial={{ opacity: 0, y: 10 }}
          animate={{ opacity: 1, y: 0 }}
          transition={{ delay: 0.14 }}
        >
          <div className="text-[28px] font-bold leading-tight tracking-tight text-[#303A34]">
            {global.wrong}
          </div>
          <div className="mt-1.5 text-[11px] font-semibold uppercase tracking-wider text-[#707970]">
            Mistakes logged
          </div>
        </motion.div>
      </div>

      <div className="mt-5 grid grid-cols-1 gap-4 lg:grid-cols-2">
        <StreakBadge variant="card" />

        {nextDrill && (
          <motion.div
            initial={{ opacity: 0, y: 10 }}
            animate={{ opacity: 1, y: 0 }}
            transition={{ delay: 0.16 }}
            className="flex flex-wrap items-center justify-between gap-5 rounded-[16px] border border-[#E3E0D7] bg-white p-5 shadow-[0_2px_10px_rgba(48,58,52,0.05)]"
          >
            <div className="flex min-w-0 flex-1 items-center gap-4">
              <div className="grid h-12 w-12 shrink-0 place-items-center rounded-[14px] bg-[#B96852]/12 text-[#B96852]">
                <Target size={24} />
              </div>

              <div className="min-w-0">
                <div className="flex flex-wrap items-center gap-2">
                  <span className="text-[11px] font-bold uppercase tracking-wider text-[#B96852]">
                    Recommended next drill
                  </span>
                  <span className="rounded-full border border-[#E3E0D7] bg-[#F6F4EE] px-2.5 py-0.5 text-[10px] font-bold uppercase tracking-wider text-[#707970]">
                    {nextDrill.reason}
                  </span>
                </div>

                <h3 className="mt-1 truncate text-lg font-bold tracking-tight text-[#303A34]">
                  {nextDrill.openingName}
                </h3>

                <div className="mt-1 flex flex-wrap items-center gap-2 text-xs text-[#707970]">
                  <span
                    className={`inline-flex items-center rounded-full border px-2 py-0.5 text-[10px] font-bold uppercase tracking-wider ${
                      nextDrill.side === "white"
                        ? "border-[#E3E0D7] bg-[#EAECE5] text-[#303A34]"
                        : "border-[#ded6e8] bg-[#efeaf4] text-[#5c5270]"
                    }`}
                  >
                    {nextDrill.side}
                  </span>
                  <span className="font-medium text-[#303A34]">
                    {nextDrill.variation}
                  </span>
                  {nextDrill.accuracy !== null && (
                    <>
                      <span>·</span>
                      <span>{nextDrill.accuracy}% accuracy</span>
                    </>
                  )}
                </div>
              </div>
            </div>

            <Link
              href={`/train/${nextDrill.openingId}?line=${nextDrill.lineId}`}
              className="inline-flex items-center justify-center gap-2 whitespace-nowrap rounded-[10px] border border-[#B96852] bg-[#B96852] px-4 py-2.5 text-sm font-semibold text-white transition-colors hover:bg-[#A65340]"
            >
              <Play size={15} />
              Start drill
              <ArrowRight size={15} />
            </Link>
          </motion.div>
        )}
      </div>

      <h2 className="mt-8 mb-3.5 flex items-center gap-2 text-[19px] font-bold text-[#303A34]">
        <BookOpen size={18} />
        Your openings
      </h2>

      <div className="grid grid-cols-1 gap-4 md:grid-cols-2 lg:grid-cols-3">
        {OPENINGS.map((opening, index) => renderOpeningCard(opening, index))}
      </div>

      <div className="mt-8 mb-3.5 flex items-center justify-between gap-3">
        <h2 className="flex items-center gap-2 text-[19px] font-bold text-[#303A34]">
          <Sparkles size={18} />
          Custom openings
        </h2>

        <Link
          href="/custom"
          className="inline-flex items-center justify-center gap-2 whitespace-nowrap rounded-[10px] border border-[#E3E0D7] bg-transparent px-3.5 py-2.5 text-sm font-semibold text-[#303A34] transition-colors hover:bg-[#EAECE5]"
        >
          <Plus size={15} />
          Create custom
        </Link>
      </div>

      {customList.length === 0 ? (
        <div className="mt-3.5 rounded-[14px] border border-dashed border-[#d6d2c7] bg-[#EAECE5] p-6 text-center text-sm text-[#707970]">
          No custom openings yet.{" "}
          <Link
            href="/custom"
            className="font-semibold text-[#B96852] hover:text-[#A65340]"
          >
            Create one
          </Link>{" "}
          by playing any moves on the board.
        </div>
      ) : (
        <div className="mt-3.5 grid grid-cols-1 gap-4 md:grid-cols-2 lg:grid-cols-3">
          {customList.map((opening, index) =>
            renderOpeningCard(opening, OPENINGS.length + index),
          )}
        </div>
      )}
    </main>
  );
}