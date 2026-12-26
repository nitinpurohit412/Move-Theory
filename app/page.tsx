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
  Target,
} from "lucide-react";

import { OPENINGS } from "@/data/openings";
import type { Opening } from "@/data/openings";
import {
  getDueCount,
  getDueItems,
  loadStore,
  PROGRESS_EVENT,
  type Store,
} from "@/lib/storage";

import { useAuth } from "@/components/AuthProvider";
import { HomeSkeleton } from "@/components/Skeletons";
import StreakBadge from "@/components/StreakBadge";
import { Pagination } from "@/components/Pagination";
import {
  groupIntoFamilies,
  getOpeningFamily,
  type OpeningFamily,
} from "@/lib/opening-families";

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
  const [searchQuery, setSearchQuery] = useState("");
  const [page, setPage] = useState(1);
  const [pageSize, setPageSize] = useState(18);

  useEffect(() => {
    setMounted(true);
  }, []);

  useEffect(() => {
    const refresh = () => {
      setStore(loadStore());
    };
    refresh();
    window.addEventListener(PROGRESS_EVENT, refresh);
    window.addEventListener("storage", refresh);
    return () => {
      window.removeEventListener(PROGRESS_EVENT, refresh);
      window.removeEventListener("storage", refresh);
    };
  }, []);

  useEffect(() => {
    const mq = window.matchMedia("(min-width: 768px)");
    const update = () => {
      setPageSize(mq.matches ? 18 : 10);
      setPage(1);
    };
    update();
    mq.addEventListener("change", update);
    return () => mq.removeEventListener("change", update);
  }, []);

  // ---- All useMemo hooks MUST come before any early return. ----

  const nextDrill = useMemo(() => {
    if (!store) return null;

    const dueItems = getDueItems(store);
    const practicedKeys = new Set(
      Object.values(store.lines)
        .filter((l) => l.correctMoves + l.wrongMoves > 0)
        .map((l) => `${l.openingId}::${l.lineId}`),
    );

    // Lines that have actually been COMPLETED (not just shared opening moves).
    const completedKeys = new Set(
      Object.values(store.lines)
        .filter((l) => l.completions > 0)
        .map((l) => `${l.openingId}::${l.lineId}`),
    );

    // 1. Weakest due line
    if (dueItems.length > 0) {
      const weakestDue = [...dueItems].sort(
        (a, b) => a.accuracy - b.accuracy,
      )[0];
      const op = OPENINGS.find((o) => o.id === weakestDue.openingId);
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

    // 2. Continue the family of the most recently completed variation
    const completedLines = Object.values(store.lines).filter(
      (l) => l.completions > 0,
    );

    if (completedLines.length > 0) {
      const mostRecent = completedLines.reduce((best, cur) => {
        const tBest = best.lastReviewed ?? best.lastPracticed ?? 0;
        const tCur = cur.lastReviewed ?? cur.lastPracticed ?? 0;
        return tCur > tBest ? cur : best;
      });

      const recentOpening = OPENINGS.find((o) => o.id === mostRecent.openingId);

      if (recentOpening) {
        const family = getOpeningFamily(recentOpening.name);
        const familyOpenings = OPENINGS.filter(
          (o) => getOpeningFamily(o.name) === family,
        );

        for (const op of familyOpenings) {
          for (const line of op.lines) {
            const key = `${op.id}::${line.id}`;
            if (!completedKeys.has(key)) {
              return {
                openingId: op.id,
                openingName: op.name,
                lineId: line.id,
                lineName: line.name,
                variation: cleanVariationName(op.name, line.name),
                side: op.side,
                reason: `Next in ${family}`,
                accuracy: null,
              };
            }
          }
        }
      }
    }

    // 3. First uncompleted line overall
    for (const opening of OPENINGS) {
      for (const line of opening.lines) {
        const key = `${opening.id}::${line.id}`;
        if (!completedKeys.has(key)) {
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

    // 4. Weakest practiced line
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
      const op = OPENINGS.find((o) => o.id === weakest.openingId);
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
  }, [store]);

  const dueTotal = useMemo(() => (store ? getDueCount(store) : 0), [store]);

  const families = useMemo<OpeningFamily[]>(
    () => groupIntoFamilies(OPENINGS),
    [],
  );

  // Static lookup: openingId → family name. Computed once per mount instead of
  // re-running getOpeningFamily() across all openings on every store change.
  const familyByOpeningId = useMemo(() => {
    const map = new Map<string, string>();
    for (const o of OPENINGS) {
      map.set(o.id, getOpeningFamily(o.name));
    }
    return map;
  }, []);

  const statsByFamily = useMemo(() => {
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
      const fam = familyByOpeningId.get(line.openingId);
      if (!fam) continue;
      const s = (acc[fam] ??= {
        correct: 0,
        wrong: 0,
        completions: 0,
        practiced: 0,
        due: 0,
      });
      s.correct += line.correctMoves;
      s.wrong += line.wrongMoves;
      s.completions += line.completions;
      if (line.correctMoves + line.wrongMoves > 0) s.practiced++;
      if (line.dueDate != null && line.dueDate <= now) s.due++;
    }

    const map: Record<
      string,
      { accuracy: number; practiced: number; completions: number; due: number }
    > = {};
    for (const [fam, s] of Object.entries(acc)) {
      const total = s.correct + s.wrong;
      map[fam] = {
        accuracy: total ? Math.round((s.correct / total) * 100) : 0,
        practiced: s.practiced,
        completions: s.completions,
        due: s.due,
      };
    }
    return map;
  }, [store, familyByOpeningId]);

  const filteredFamilies = useMemo(() => {
    const q = searchQuery.trim().toLowerCase();
    if (!q) return families;

    const scored = families
      .map((f) => {
        const name = f.name.toLowerCase();
        let score = 0;

        if (name === q) score = 4;
        else if (name.startsWith(q)) score = 3;
        else if (name.includes(q)) score = 2;
        else if (f.searchText.includes(q)) score = 1;

        return { family: f, score };
      })
      .filter((x) => x.score > 0);

    scored.sort((a, b) => {
      if (b.score !== a.score) return b.score - a.score;
      return a.family.name.localeCompare(b.family.name);
    });

    return scored.map((x) => x.family);
  }, [families, searchQuery]);

  const totalPages = Math.max(1, Math.ceil(filteredFamilies.length / pageSize));
  const currentPage = Math.min(page, totalPages);
  const visibleFamilies = useMemo(
    () =>
      filteredFamilies.slice(
        (currentPage - 1) * pageSize,
        currentPage * pageSize,
      ),
    [filteredFamilies, currentPage, pageSize],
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

  if (!store) {
    return (
      <main className="mx-auto max-w-[1160px] px-3 py-7 pb-10 sm:px-6 sm:py-9">
        {pageHead}
        <HomeSkeleton />
      </main>
    );
  }

  function renderFamilyCard(family: OpeningFamily, index: number) {
    const stats = statsByFamily[family.name] ?? {
      accuracy: 0,
      practiced: 0,
      completions: 0,
      due: 0,
    };
    const totalLines = family.openings.reduce(
      (sum, o) => sum + o.lines.length,
      0,
    );
    const variationCount = family.openings.length;

    const sides = new Set(family.openings.map((o) => o.side));
    const sideLabel = sides.size === 1 ? Array.from(sides)[0] : null;

    let statusLabel = "Not started";
    let statusClass = "border-[#E3E0D7] bg-[#EAECE5] text-[#707970]";

    if (stats.due > 0) {
      statusLabel = `${stats.due} due`;
      statusClass = "border-[#C66B62]/30 bg-[#C66B62]/10 text-[#9f4a42]";
    } else if (stats.practiced === 0) {
      statusLabel = "New";
      statusClass = "border-[#ded6e8] bg-[#efeaf4] text-[#5c5270]";
    } else if (stats.practiced >= totalLines && stats.accuracy >= 80) {
      statusLabel = "Mastered";
      statusClass = "border-[#829580]/40 bg-[#829580]/15 text-[#4f644d]";
    } else {
      statusLabel = "In progress";
      statusClass = "border-[#D8AD65]/50 bg-[#D8AD65]/15 text-[#8a6a2f]";
    }

    return (
      <motion.article
        key={family.slug}
        className="flex flex-col gap-3 rounded-[14px] border border-[#E3E0D7] bg-white p-5 shadow-[0_2px_10px_rgba(48,58,52,0.05)] transition-colors hover:border-[#d6d2c7]"
        initial={{ opacity: 0, y: 14 }}
        animate={{ opacity: 1, y: 0 }}
        transition={{ delay: Math.min(index * 0.05, 0.3), duration: 0.25 }}
      >
        <div className="flex items-start justify-between gap-2.5">
          <div>
            <h3 className="text-base font-bold text-[#303A34]">
              {family.name}
            </h3>
            <div className="mt-1 flex items-center gap-2 text-xs text-[#707970]">
              <span className="inline-flex items-center gap-1">
                <Layers size={12} />
                {variationCount}{" "}
                {variationCount === 1 ? "variation" : "variations"}
              </span>
              <span className="text-[#707970]/70">
                · {totalLines} {totalLines === 1 ? "line" : "lines"}
              </span>
            </div>
          </div>

          <div className="flex flex-col items-end gap-1.5">
            {sideLabel && (
              <span
                className={`inline-flex items-center gap-1 rounded-full border px-2.5 py-0.5 text-[10px] font-bold uppercase tracking-wider ${
                  sideLabel === "white"
                    ? "border-[#E3E0D7] bg-[#EAECE5] text-[#303A34]"
                    : "border-[#ded6e8] bg-[#efeaf4] text-[#5c5270]"
                }`}
              >
                {sideLabel}
              </span>
            )}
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
            {stats.practiced} / {totalLines} practiced
          </span>
          <span>{stats.completions} completions</span>
        </div>

        <Link
          href={`/openings/${family.slug}`}
          className="mt-1 inline-flex items-center justify-center gap-2 whitespace-nowrap rounded-[10px] border border-[#B96852] bg-[#B96852] px-3.5 py-2.5 text-sm font-semibold text-white transition-colors hover:bg-[#A65340]"
        >
          View variations
          <ArrowRight size={15} />
        </Link>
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

      <div className="mt-3 grid grid-cols-1 gap-4 lg:grid-cols-2">
        <StreakBadge variant="card" />

        {nextDrill && (
          <motion.div
            initial={{ opacity: 0, y: 10 }}
            animate={{ opacity: 1, y: 0 }}
            transition={{ delay: 0.16 }}
            className="flex flex-col gap-4 rounded-[16px] border border-[#E3E0D7] bg-white p-4 shadow-[0_2px_10px_rgba(48,58,52,0.05)] sm:flex-row sm:items-center sm:justify-between sm:p-5"
          >
            <div className="flex min-w-0 flex-1 items-start gap-3 sm:items-center sm:gap-4">
              <div className="grid h-10 w-10 shrink-0 place-items-center rounded-[12px] bg-[#B96852]/12 text-[#B96852] sm:h-12 sm:w-12 sm:rounded-[14px]">
                <Target className="h-5 w-5 sm:h-6 sm:w-6" />
              </div>

              <div className="min-w-0 flex-1">
                <div className="flex flex-wrap items-center gap-1.5 sm:gap-2">
                  <span className="text-[10px] font-bold uppercase tracking-wider text-[#B96852] sm:text-[11px]">
                    Recommended next drill
                  </span>
                  <span className="rounded-full border border-[#E3E0D7] bg-[#F6F4EE] px-2 py-0.5 text-[10px] font-bold uppercase tracking-wider text-[#707970]">
                    {nextDrill.reason}
                  </span>
                </div>

                <h3 className="mt-1 break-words text-base font-bold leading-tight tracking-tight text-[#303A34] sm:text-lg">
                  {nextDrill.openingName}
                </h3>

                <div className="mt-1.5 flex flex-wrap items-center gap-x-2 gap-y-1 text-xs text-[#707970]">
                  <span
                    className={`inline-flex items-center rounded-full border px-2 py-0.5 text-[10px] font-bold uppercase tracking-wider ${
                      nextDrill.side === "white"
                        ? "border-[#E3E0D7] bg-[#EAECE5] text-[#303A34]"
                        : "border-[#ded6e8] bg-[#efeaf4] text-[#5c5270]"
                    }`}
                  >
                    {nextDrill.side}
                  </span>
                  <span className="min-w-0 break-words font-medium text-[#303A34]">
                    {nextDrill.variation}
                  </span>
                  {nextDrill.accuracy !== null && (
                    <>
                      <span aria-hidden="true">·</span>
                      <span className="whitespace-nowrap">
                        {nextDrill.accuracy}% accuracy
                      </span>
                    </>
                  )}
                </div>
              </div>
            </div>

            <Link
              href={`/train/${nextDrill.openingId}?line=${nextDrill.lineId}`}
              className="inline-flex w-full shrink-0 items-center justify-center gap-2 whitespace-nowrap rounded-[10px] border border-[#B96852] bg-[#B96852] px-4 py-2.5 text-sm font-semibold text-white transition-colors hover:bg-[#A65340] sm:w-auto"
            >
              <Play size={15} />
              Start drill
              <ArrowRight size={15} />
            </Link>
          </motion.div>
        )}
      </div>

      <div className="mt-8 mb-3.5 flex flex-wrap items-center justify-between gap-3">
        <h2 className="flex items-center gap-2 text-[19px] font-bold text-[#303A34]">
          <BookOpen size={18} />
          Your openings
          <span className="text-sm font-semibold text-[#707970]">
            ({filteredFamilies.length}{" "}
            {filteredFamilies.length === 1 ? "family" : "families"})
          </span>
        </h2>

        <input
          type="search"
          value={searchQuery}
          onChange={(e) => {
            setSearchQuery(e.target.value);
            setPage(1);
          }}
          placeholder="Search openings or variations…"
          className="w-full rounded-[10px] border border-[#E3E0D7] bg-white px-3 py-2 text-sm text-[#303A34] outline-none focus:border-[#B96852] focus:ring-2 focus:ring-[#B96852]/20 sm:w-[280px]"
        />
      </div>

      {filteredFamilies.length === 0 ? (
        <div className="rounded-[14px] border border-dashed border-[#d6d2c7] bg-[#EAECE5] p-6 text-center text-sm text-[#707970]">
          No openings match &ldquo;{searchQuery}&rdquo;.
        </div>
      ) : (
        <>
          <div className="grid grid-cols-1 gap-4 md:grid-cols-2 lg:grid-cols-3">
            {visibleFamilies.map((family, index) =>
              renderFamilyCard(family, index),
            )}
          </div>

          <Pagination
            page={currentPage}
            totalPages={totalPages}
            onPageChange={setPage}
          />
        </>
      )}
    </main>
  );
}
