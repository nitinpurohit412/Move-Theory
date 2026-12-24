"use client";

import Link from "next/link";
import { usePathname } from "next/navigation";
import { useEffect, useState } from "react";
import { motion } from "motion/react";
import { BookOpen, BrainCircuit, LogOut, Plus } from "lucide-react";
import KnightLogo from "@/components/KnightLogo";
import { getDueCount, loadStore, PROGRESS_EVENT } from "@/lib/storage";
import { useAuth } from "@/components/AuthProvider";
import StreakBadge from "@/components/StreakBadge";

export default function Navbar() {
  const pathname = usePathname();
  const { user, displayName, signOut } = useAuth();

  const [due, setDue] = useState(0);
  const [mounted, setMounted] = useState(false);

  useEffect(() => {
    setMounted(true);
  }, []);

  const isAuthPage = pathname === "/login" || pathname === "/signup";

  useEffect(() => {
    const refresh = () => setDue(getDueCount(loadStore()));
    refresh();

    window.addEventListener(PROGRESS_EVENT, refresh);
    window.addEventListener("storage", refresh);

    return () => {
      window.removeEventListener(PROGRESS_EVENT, refresh);
      window.removeEventListener("storage", refresh);
    };
  }, [user?.id]);

  const isOpenings = pathname === "/" || pathname.startsWith("/train");
  const isReview = pathname.startsWith("/review");
  const isCustom = pathname.startsWith("/custom");

  return (
    <header className="sticky top-0 z-40 border-b border-[#E3E0D7] bg-[#F6F4EE]/90 backdrop-blur-md">
      <div className="mx-auto flex max-w-[1160px] items-center justify-between gap-4 px-6 py-3.5">
        <Link
          href={mounted && user ? "/" : "/login"}
          className="flex items-center gap-2.5 text-lg font-bold tracking-tight text-[#303A34]"
        >
          <KnightLogo size={34} />
          <span>Move Theory</span>
        </Link>

        {!isAuthPage && (
          <>
            <nav className="flex items-center gap-1 rounded-xl border border-[#E3E0D7] bg-[#EAECE5] p-1">
              <Link
                href="/"
                className={`relative isolate z-0 inline-flex items-center gap-1.5 rounded-[9px] px-3.5 py-2 text-sm font-semibold transition-colors ${
                  isOpenings
                    ? "text-white"
                    : "text-[#707970] hover:text-[#303A34]"
                }`}
              >
                {isOpenings && (
                  <motion.span
                    layoutId="nav-pill"
                    className="absolute inset-0 -z-10 rounded-[9px] bg-[#B96852]"
                    transition={{ type: "spring", stiffness: 450, damping: 34 }}
                  />
                )}
                <BookOpen size={15} />
                <span>Openings</span>
              </Link>

              <Link
                href="/custom"
                className={`relative isolate z-0 inline-flex items-center gap-1.5 rounded-[9px] px-3.5 py-2 text-sm font-semibold transition-colors ${
                  isCustom
                    ? "text-white"
                    : "text-[#707970] hover:text-[#303A34]"
                }`}
              >
                {isCustom && (
                  <motion.span
                    layoutId="nav-pill"
                    className="absolute inset-0 -z-10 rounded-[9px] bg-[#B96852]"
                    transition={{ type: "spring", stiffness: 450, damping: 34 }}
                  />
                )}
                <Plus size={15} />
                <span>Custom</span>
              </Link>

              <Link
                href="/review"
                className={`relative isolate z-0 inline-flex items-center gap-1.5 rounded-[9px] px-3.5 py-2 text-sm font-semibold transition-colors ${
                  isReview
                    ? "text-white"
                    : "text-[#707970] hover:text-[#303A34]"
                }`}
              >
                {isReview && (
                  <motion.span
                    layoutId="nav-pill"
                    className="absolute inset-0 -z-10 rounded-[9px] bg-[#B96852]"
                    transition={{ type: "spring", stiffness: 450, damping: 34 }}
                  />
                )}
                <BrainCircuit size={15} />
                <span>Review</span>
                {mounted && due > 0 && (
                  <span
                    className={`inline-flex h-5 min-w-5 items-center justify-center rounded-full px-1.5 text-[11px] font-bold ${
                      isReview
                        ? "bg-white text-[#B96852]"
                        : "bg-[#C66B62] text-white"
                    }`}
                  >
                    {due}
                  </span>
                )}
              </Link>
            </nav>

            <div className="flex items-center gap-2">
              {mounted && user && (
                <>
                  <StreakBadge variant="nav" />
                  <span
                    className="hidden max-w-[160px] truncate text-[13px] font-semibold text-[#303A34] sm:inline"
                    title={displayName ?? ""}
                  >
                    {displayName}
                  </span>
                  <button
                    onClick={() => signOut()}
                    className="inline-flex items-center justify-center gap-2 whitespace-nowrap rounded-[10px] border border-[#E3E0D7] bg-transparent px-3.5 py-2 text-sm font-semibold text-[#303A34] transition-colors hover:bg-[#EAECE5]"
                  >
                    <LogOut size={14} />
                    Sign out
                  </button>
                </>
              )}
            </div>
          </>
        )}
      </div>
    </header>
  );
}