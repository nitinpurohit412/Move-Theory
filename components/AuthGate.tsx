"use client";

import { useEffect, useState } from "react";
import { usePathname, useRouter } from "next/navigation";
import { Loader2 } from "lucide-react";
import { useAuth } from "@/components/AuthProvider";
import KnightLogo from "@/components/KnightLogo";

function LoadingOverlay({
  showCrown,
  label,
}: {
  showCrown: boolean;
  label: string;
}) {
  return (
    <div className="fixed inset-0 z-50 flex flex-col items-center justify-center gap-3 bg-[#F6F4EE] text-sm text-[#707970]">
      {showCrown && (
        <div className="mb-1 flex items-center justify-center">
          <KnightLogo size={44} />
        </div>
      )}
      <Loader2 className="animate-spin" size={20} />
      <span>{label}</span>
    </div>
  );
}

export default function AuthGate({ children }: { children: React.ReactNode }) {
  const { user, loading } = useAuth();
  const pathname = usePathname();
  const router = useRouter();
  const [mounted, setMounted] = useState(false);

  useEffect(() => {
    setMounted(true);
  }, []);

  const isAuthPage = pathname === "/login" || pathname === "/signup";

  useEffect(() => {
    if (!mounted || loading) return;

    if (!user && !isAuthPage) {
      router.replace("/login");
    } else if (user && isAuthPage) {
      router.replace("/");
    }
  }, [user, loading, isAuthPage, router, mounted]);

  // Auth pages: always render children immediately so Next.js can prerender them.
  if (isAuthPage) {
    return (
      <>
        {children}
        {mounted && loading && (
          <LoadingOverlay showCrown label="Checking session…" />
        )}
        {mounted && !loading && user && (
          <LoadingOverlay showCrown={false} label="Redirecting…" />
        )}
      </>
    );
  }

  // Protected pages: render children under an overlay until verified.
  const locked = !mounted || loading || !user;

  return (
    <>
      <div
        className={locked ? "pointer-events-none select-none opacity-0" : ""}
        aria-hidden={locked || undefined}
        inert={locked || undefined}
      >
        {children}
      </div>
      {locked && (
        <LoadingOverlay
          showCrown={mounted && loading}
          label={
            !mounted || loading ? "Checking session…" : "Redirecting to login…"
          }
        />
      )}
    </>
  );
}