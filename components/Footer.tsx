"use client";

import Link from "next/link";
import { usePathname } from "next/navigation";
import { BrainCircuit, MessageSquare, Plus } from "lucide-react";
import KnightLogo from "@/components/KnightLogo";

export default function Footer() {
  const pathname = usePathname();

  if (pathname === "/login" || pathname === "/signup") return null;

  const year = new Date().getFullYear();

  return (
    <footer className="border-t border-[#E3E0D7] bg-[#F6F4EE]">
      <div className="mx-auto flex max-w-[1160px] flex-col items-center gap-6 px-3 py-9 text-center sm:px-6 sm:py-11">
        {/* Brand with rook logo */}
        <Link href="/" className="flex items-center gap-4">
          <KnightLogo size={40} />
          <div className="text-left">
            <div className="text-lg font-bold tracking-tight text-[#303A34]">
              Move Theory
            </div>
            <div className="mt-0.5 text-sm text-[#707970]">
              Spaced-repetition chess opening trainer.
            </div>
          </div>
        </Link>

        {/* Nav links */}
        <nav
          aria-label="Footer navigation"
          className="flex flex-wrap items-center justify-center gap-x-6 gap-y-2 text-sm font-semibold text-[#707970]"
        >
          <Link
            href="/custom"
            className="inline-flex items-center gap-2 transition-colors hover:text-[#303A34]"
          >
            <Plus size={16} />
            Custom openings
          </Link>
          <Link
            href="/review"
            className="inline-flex items-center gap-2 transition-colors hover:text-[#303A34]"
          >
            <BrainCircuit size={16} />
            Review
          </Link>
          <Link
            href="/feedback"
            className="inline-flex items-center gap-2 transition-colors hover:text-[#303A34]"
          >
            <MessageSquare size={16} />
            Feedback
          </Link>
        </nav>
      </div>

      <div className="border-t border-[#E3E0D7]/70">
        <div className="mx-auto max-w-[1160px] px-3 py-4 text-center text-[13px] text-[#707970] sm:px-6 sm:py-5">
          <div>© {year} Move Theory. All rights reserved.</div>
          <div className="mt-1 text-[11.5px] text-[#707970]/80">
            Opening data from{" "}
            <a
              href="https://github.com/Maahi420/chess-openings-data"
              target="_blank"
              rel="noreferrer"
              className="font-semibold hover:text-[#303A34]"
            >
              Maahi420/chess-openings-data
            </a>{" "}
            (CC-BY 4.0)
          </div>
        </div>
      </div>
    </footer>
  );
}