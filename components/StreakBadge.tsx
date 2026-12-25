"use client";

import { useEffect, useState } from "react";
import { Flame } from "lucide-react";
import { getStreakSummary, STREAK_EVENT } from "@/lib/streak";
import { useAuth } from "@/components/AuthProvider";

export default function StreakBadge({
  variant = "nav",
}: {
  variant?: "nav" | "pill" | "card";
}) {
  const { user } = useAuth();
  const [mounted, setMounted] = useState(false);
  const [streak, setStreak] = useState(0);
  const [longestStreak, setLongestStreak] = useState(0);
  const [isActiveToday, setIsActiveToday] = useState(false);

  useEffect(() => {
    setMounted(true);

    const refresh = () => {
      const s = getStreakSummary();
      setStreak(s.currentStreak);
      setLongestStreak(s.longestStreak);
      setIsActiveToday(s.isActiveToday);
    };

    refresh();

    window.addEventListener(STREAK_EVENT, refresh);
    window.addEventListener("storage", refresh);

    return () => {
      window.removeEventListener(STREAK_EVENT, refresh);
      window.removeEventListener("storage", refresh);
    };
  }, [user?.id]);

  if (!mounted) return null;

  if (variant === "nav") {
    if (streak <= 0) return null;

    return (
      <span
        title={
          isActiveToday
            ? `${streak}-day streak (active today)`
            : `${streak}-day streak — play a move today to keep it alive`
        }
        className={`inline-flex items-center gap-0.5 rounded-full border px-2 py-1 text-[11px] font-bold sm:gap-1 sm:px-2.5 sm:text-xs ${
          isActiveToday
            ? "border-[#B96852]/30 bg-[#B96852]/10 text-[#B96852]"
            : "border-[#E3E0D7] bg-[#EAECE5] text-[#707970]"
        }`}
      >
        <Flame size={12} className="sm:h-[13px] sm:w-[13px]" />
        {streak}
      </span>
    );
  }

  if (variant === "pill") {
    return (
      <span className="inline-flex items-center gap-1.5 rounded-full border border-[#E3E0D7] bg-white px-3 py-1 text-xs font-bold text-[#303A34] shadow-[0_2px_10px_rgba(48,58,52,0.05)]">
        <Flame size={14} className="text-[#B96852]" />
        {streak} day{streak === 1 ? "" : "s"} streak
        {isActiveToday && (
          <span className="h-1.5 w-1.5 rounded-full bg-[#829580]" />
        )}
      </span>
    );
  }

  // Card variant for Home page
  return (
    <div className="flex flex-wrap items-center justify-between gap-4 rounded-[16px] border border-[#E3E0D7] bg-white p-5 shadow-[0_2px_10px_rgba(48,58,52,0.05)]">
      <div className="flex min-w-0 flex-1 items-center gap-3.5">
        <div className="grid h-12 w-12 shrink-0 place-items-center rounded-[14px] bg-[#B96852]/12 text-[#B96852]">
          <Flame size={24} />
        </div>

        <div className="min-w-0">
          <div className="text-[28px] font-bold leading-none tracking-tight text-[#303A34]">
            {streak}
          </div>
          <div className="mt-1 text-[11px] font-semibold uppercase tracking-wider text-[#707970]">
            Day streak
          </div>
          <div className="mt-1.5 text-xs text-[#707970]">
            {isActiveToday
              ? "Active today — streak secured."
              : streak > 0
                ? "Play one move today to keep it alive."
                : "Practice one opening today to start a streak."}
          </div>
        </div>
      </div>

      <div className="text-right">
        <div className="text-[11px] font-bold uppercase tracking-wider text-[#707970]">
          Longest
        </div>
        <div className="text-xl font-bold text-[#303A34]">{longestStreak}</div>
      </div>
    </div>
  );
}
