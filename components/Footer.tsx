"use client";

import { usePathname } from "next/navigation";
import KnightLogo from "@/components/KnightLogo";

export default function Footer() {
  const pathname = usePathname();

  if (pathname === "/login" || pathname === "/signup") return null;

  const year = new Date().getFullYear();

  return (
    <footer className="border-t border-[#E3E0D7] bg-[#F6F4EE]">
      <div className="mx-auto flex max-w-[1160px] flex-col items-center gap-6 px-3 py-9 text-center sm:px-6 sm:py-11">
        <div className="flex items-center gap-4">
          <KnightLogo size={40} />
          <div className="text-left">
            <div className="text-lg font-bold tracking-tight text-[#303A34]">
              Move Theory
            </div>
            <div className="mt-0.5 text-sm text-[#707970]">
              Spaced-repetition chess opening trainer.
            </div>
          </div>
        </div>
      </div>

      <div className="border-t border-[#E3E0D7]/70">
        <div className="mx-auto max-w-[1160px] px-3 py-4 text-center text-[13px] text-[#707970] sm:px-6 sm:py-5">
          © {year} Move Theory. All rights reserved.
        </div>
      </div>
    </footer>
  );
}