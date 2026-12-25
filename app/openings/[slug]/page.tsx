"use client";

import Link from "next/link";
import { useParams } from "next/navigation";
import { useEffect, useMemo, useState } from "react";
import { ArrowLeft, BookOpen } from "lucide-react";

import { OPENINGS } from "@/data/openings";
import type { Opening } from "@/data/openings";
import {
  getDueItems,
  loadStore,
  PROGRESS_EVENT,
  type Store,
} from "@/lib/storage";
import { CUSTOM_EVENT, loadCustomOpenings } from "@/lib/custom-openings";
import { OpeningCard, type OpeningStats } from "@/components/OpeningCard";
import { Pagination } from "@/components/Pagination";
import { getOpeningFamily, familyToSlug } from "@/lib/opening-families";

export default function FamilyPage() {
  const params = useParams<{ slug: string }>();
  const slug = params.slug;

  const [store, setStore] = useState<Store | null>(null);
  const [customOpenings, setCustomOpenings] = useState<Opening[] | null>(null);
  const [searchQuery, setSearchQuery] = useState("");
  const [page, setPage] = useState(1);
  const [pageSize, setPageSize] = useState(18);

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
    const mq = window.matchMedia("(min-width: 768px)");
    const update = () => {
      setPageSize(mq.matches ? 18 : 10);
      setPage(1);
    };
    update();
    mq.addEventListener("change", update);
    return () => mq.removeEventListener("change", update);
  }, []);

  const allOpenings = useMemo<Opening[]>(
    () => [...OPENINGS, ...(customOpenings ?? [])],
    [customOpenings],
  );

  const family = useMemo(() => {
    if (!customOpenings) return null;
    for (const o of allOpenings) {
      const name = getOpeningFamily(o.name);
      if (familyToSlug(name) === slug) return name;
    }
    return null;
  }, [allOpenings, customOpenings, slug]);

  const familyOpenings = useMemo(() => {
    if (!family) return [];
    return allOpenings.filter((o) => getOpeningFamily(o.name) === family);
  }, [allOpenings, family]);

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
      if (line.correctMoves + line.wrongMoves > 0) s.practiced++;
      if (line.dueDate != null && line.dueDate <= now) s.due++;
    }
    const map: Record<string, OpeningStats> = {};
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

  const filteredVariations = useMemo(() => {
    const q = searchQuery.trim().toLowerCase();
    if (!q) return familyOpenings;

    return familyOpenings
      .map((o) => {
        const name = o.name.toLowerCase();
        let score = 0;

        if (name === q) score = 3;
        else if (name.startsWith(q)) score = 2;
        else if (name.includes(q)) score = 1;

        return { opening: o, score };
      })
      .filter((x) => x.score > 0)
      .sort((a, b) => {
        if (b.score !== a.score) return b.score - a.score;
        return a.opening.name.localeCompare(b.opening.name);
      })
      .map((x) => x.opening);
  }, [familyOpenings, searchQuery]);

  const totalPages = Math.max(
    1,
    Math.ceil(filteredVariations.length / pageSize),
  );
  const currentPage = Math.min(page, totalPages);
  const visibleVariations = useMemo(
    () =>
      filteredVariations.slice(
        (currentPage - 1) * pageSize,
        currentPage * pageSize,
      ),
    [filteredVariations, currentPage, pageSize],
  );

  if (!store || !customOpenings) {
    return (
      <main className="mx-auto max-w-[1160px] px-3 py-7 pb-10 sm:px-6 sm:py-9">
        <div className="text-[#707970]">Loading…</div>
      </main>
    );
  }

  if (!family) {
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
          Opening family not found.
        </div>
      </main>
    );
  }

  return (
    <main className="mx-auto max-w-[1160px] px-3 py-7 pb-10 sm:px-6 sm:py-9">
      <Link
        href="/"
        className="mb-2 inline-flex items-center gap-1.5 text-sm font-semibold text-[#707970] hover:text-[#303A34]"
      >
        <ArrowLeft size={15} />
        Openings
      </Link>

      <div className="mb-6 flex flex-wrap items-end justify-between gap-4">
        <div>
          <h1 className="text-3xl font-bold tracking-tight text-[#303A34] sm:text-4xl">
            {family}
          </h1>
          <p className="mt-2 max-w-[620px] text-[15px] text-[#707970]">
            {familyOpenings.length}{" "}
            {familyOpenings.length === 1 ? "variation" : "variations"} in this
            opening family. Pick one to practice.
          </p>
        </div>
      </div>

      <div className="mb-3.5 flex flex-wrap items-center justify-between gap-3">
        <h2 className="flex items-center gap-2 text-[19px] font-bold text-[#303A34]">
          <BookOpen size={18} />
          Variations
          <span className="text-sm font-semibold text-[#707970]">
            ({filteredVariations.length})
          </span>
        </h2>

        <input
          type="search"
          value={searchQuery}
          onChange={(e) => {
            setSearchQuery(e.target.value);
            setPage(1);
          }}
          placeholder="Search variations…"
          className="w-full rounded-[10px] border border-[#E3E0D7] bg-white px-3 py-2 text-sm text-[#303A34] outline-none focus:border-[#B96852] focus:ring-2 focus:ring-[#B96852]/20 sm:w-[260px]"
        />
      </div>

      {filteredVariations.length === 0 ? (
        <div className="rounded-[14px] border border-dashed border-[#d6d2c7] bg-[#EAECE5] p-6 text-center text-sm text-[#707970]">
          No variations match &ldquo;{searchQuery}&rdquo;.
        </div>
      ) : (
        <>
          <div className="grid grid-cols-1 gap-4 md:grid-cols-2 lg:grid-cols-3">
            {visibleVariations.map((opening, index) => (
              <OpeningCard
                key={opening.id}
                opening={opening}
                stats={
                  statsByOpening[opening.id] ?? {
                    accuracy: 0,
                    practiced: 0,
                    completions: 0,
                    due: 0,
                  }
                }
                index={index}
              />
            ))}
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
