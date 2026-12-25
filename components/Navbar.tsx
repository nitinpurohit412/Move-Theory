'use client';

import Link from 'next/link';
import { usePathname } from 'next/navigation';
import { useEffect, useState } from 'react';
import { motion } from 'motion/react';
import {
  BookOpen,
  BrainCircuit,
  LogOut,
  MessageSquareHeart,
  Plus,
} from 'lucide-react';
import { getDueCount, loadStore, PROGRESS_EVENT } from '@/lib/storage';
import { useAuth } from '@/components/AuthProvider';
import KnightLogo from '@/components/KnightLogo';
import StreakBadge from '@/components/StreakBadge';

export default function Navbar() {
  const pathname = usePathname();
  const { user, displayName, signOut } = useAuth();

  const [due, setDue] = useState(0);
  const [mounted, setMounted] = useState(false);

  useEffect(() => {
    setMounted(true);
  }, []);

  const isAuthPage = pathname === '/login' || pathname === '/signup';

  useEffect(() => {
    const refresh = () => setDue(getDueCount(loadStore()));
    refresh();

    window.addEventListener(PROGRESS_EVENT, refresh);
    window.addEventListener('storage', refresh);

    return () => {
      window.removeEventListener(PROGRESS_EVENT, refresh);
      window.removeEventListener('storage', refresh);
    };
  }, []);

  const isOpenings = pathname === '/' || pathname.startsWith('/train');
  const isReview = pathname.startsWith('/review');
  const isCustom = pathname.startsWith('/custom');
  const isFeedback = pathname.startsWith('/feedback');

  return (
    <header className="sticky top-0 z-40 border-b border-[#E3E0D7] bg-[#F6F4EE]/90 backdrop-blur-md">
      <div className="mx-auto flex max-w-[1160px] items-center justify-between gap-2 px-3 py-2.5 sm:gap-4 sm:px-6 sm:py-3.5">
        {/* Brand */}
        <Link
          href={mounted && user ? '/' : '/login'}
          className="flex shrink-0 items-center gap-2 text-base font-bold tracking-tight text-[#303A34] sm:gap-2.5 sm:text-lg"
        >
          <KnightLogo size={32} />
          <span className="hidden sm:inline">Move Theory</span>
        </Link>

        {!isAuthPage && (
          <>
            {/* Center nav links — icon-only on mobile, text on md+ */}
            <nav className="flex items-center gap-0.5 rounded-xl border border-[#E3E0D7] bg-[#EAECE5] p-0.5 sm:gap-1 sm:p-1">
              <Link
                href="/"
                title="Openings"
                aria-label="Openings"
                className={`relative isolate z-0 inline-flex items-center gap-1.5 rounded-[9px] px-2.5 py-2 text-sm font-semibold transition-colors sm:px-3 sm:py-2 lg:px-3.5 ${
                  isOpenings
                    ? 'text-white'
                    : 'text-[#707970] hover:text-[#303A34]'
                }`}
              >
                {isOpenings && (
                  <motion.span
                    layoutId="nav-pill"
                    className="absolute inset-0 -z-10 rounded-[9px] bg-[#B96852]"
                    transition={{ type: 'spring', stiffness: 450, damping: 34 }}
                  />
                )}
                <BookOpen size={16} className="shrink-0" />
                <span className="hidden md:inline">Openings</span>
              </Link>

              <Link
                href="/custom"
                title="Custom openings"
                aria-label="Custom openings"
                className={`relative isolate z-0 inline-flex items-center gap-1.5 rounded-[9px] px-2.5 py-2 text-sm font-semibold transition-colors sm:px-3 sm:py-2 lg:px-3.5 ${
                  isCustom
                    ? 'text-white'
                    : 'text-[#707970] hover:text-[#303A34]'
                }`}
              >
                {isCustom && (
                  <motion.span
                    layoutId="nav-pill"
                    className="absolute inset-0 -z-10 rounded-[9px] bg-[#B96852]"
                    transition={{ type: 'spring', stiffness: 450, damping: 34 }}
                  />
                )}
                <Plus size={16} className="shrink-0" />
                <span className="hidden md:inline">Custom</span>
              </Link>

              <Link
                href="/review"
                title="Review queue"
                aria-label="Review queue"
                className={`relative isolate z-0 inline-flex items-center gap-1.5 rounded-[9px] px-2.5 py-2 text-sm font-semibold transition-colors sm:px-3 sm:py-2 lg:px-3.5 ${
                  isReview
                    ? 'text-white'
                    : 'text-[#707970] hover:text-[#303A34]'
                }`}
              >
                {isReview && (
                  <motion.span
                    layoutId="nav-pill"
                    className="absolute inset-0 -z-10 rounded-[9px] bg-[#B96852]"
                    transition={{ type: 'spring', stiffness: 450, damping: 34 }}
                  />
                )}
                <BrainCircuit size={16} className="shrink-0" />
                <span className="hidden md:inline">Review</span>
                {mounted && due > 0 && (
                  <span
                    className={`inline-flex h-4 min-w-4 items-center justify-center rounded-full px-1 text-[10px] font-bold md:h-5 md:min-w-5 md:px-1.5 md:text-[11px] ${
                      isReview
                        ? 'bg-white text-[#B96852]'
                        : 'bg-[#C66B62] text-white'
                    }`}
                  >
                    {due}
                  </span>
                )}
              </Link>

              <Link
                href="/feedback"
                title="Reviews & requests"
                aria-label="Reviews and requests"
                className={`relative isolate z-0 inline-flex items-center gap-1.5 rounded-[9px] px-2.5 py-2 text-sm font-semibold transition-colors sm:px-3 sm:py-2 lg:px-3.5 ${
                  isFeedback
                    ? 'text-white'
                    : 'text-[#707970] hover:text-[#303A34]'
                }`}
              >
                {isFeedback && (
                  <motion.span
                    layoutId="nav-pill"
                    className="absolute inset-0 -z-10 rounded-[9px] bg-[#B96852]"
                    transition={{ type: 'spring', stiffness: 450, damping: 34 }}
                  />
                )}
                <MessageSquareHeart size={16} className="shrink-0" />
                <span className="hidden md:inline">Feedback</span>
              </Link>
            </nav>

            {/* Right auth / streak */}
            <div className="flex shrink-0 items-center gap-1.5 sm:gap-2">
              {mounted && user && (
                <>
                  <StreakBadge variant="nav" />

                  <span
                    className="hidden max-w-[140px] truncate text-[13px] font-semibold text-[#303A34] lg:inline"
                    title={displayName ?? ''}
                  >
                    {displayName}
                  </span>

                  <button
                    onClick={() => signOut()}
                    title="Sign out"
                    aria-label="Sign out"
                    className="inline-flex items-center justify-center gap-2 whitespace-nowrap rounded-[10px] border border-[#E3E0D7] bg-transparent px-2.5 py-2 text-sm font-semibold text-[#303A34] transition-colors hover:bg-[#EAECE5] sm:px-3.5"
                  >
                    <LogOut size={15} />
                    <span className="hidden lg:inline">Sign out</span>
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