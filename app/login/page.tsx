"use client";

import { useState } from "react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { motion } from "motion/react";
import {
  AlertCircle,
  ArrowRight,
  Eye,
  EyeOff,
  Lock,
  Mail,
} from "lucide-react";
import { useAuth } from "@/components/AuthProvider";
import KnightLogo from "@/components/KnightLogo";

export default function LoginPage() {
  const router = useRouter();
  const { signIn } = useAuth();

  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [showPassword, setShowPassword] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [busy, setBusy] = useState(false);

  async function handleSubmit(e: React.FormEvent) {
    e.preventDefault();
    setBusy(true);
    setError(null);

    const res = await signIn(email.trim(), password);
    setBusy(false);

    if (res.error) {
      setError(res.error);
      return;
    }

    router.replace("/");
  }

  return (
    <main className="grid min-h-[calc(100dvh-63px)] place-items-center px-4 pt-8 pb-16 sm:px-5">
      <motion.div
        className="w-full max-w-[430px] rounded-[18px] border border-[#E3E0D7] bg-white px-5 pt-8 pb-6 shadow-[0_10px_30px_rgba(48,58,52,0.07)] sm:px-7"
        initial={{ opacity: 0, y: 14 }}
        animate={{ opacity: 1, y: 0 }}
        transition={{ duration: 0.28 }}
      >
        <div className="mb-6 text-center">
          <div className="mx-auto mb-3 flex items-center justify-center">
            <KnightLogo size={48} />
          </div>
          <h1 className="mb-2 text-[26px] font-bold tracking-tight text-[#303A34]">
            Welcome back
          </h1>
          <p className="text-[13.5px] leading-relaxed text-[#707970]">
            Log in to continue your Move Theory training and synced progress.
          </p>
        </div>

        <form className="flex flex-col gap-3.5" onSubmit={handleSubmit}>
          <div className="flex flex-col gap-1.5">
            <label
              htmlFor="login-email"
              className="text-[11px] font-bold uppercase tracking-wider text-[#707970]"
            >
              Email
            </label>
            <div className="relative flex items-center">
              <Mail
                size={16}
                className="pointer-events-none absolute left-3 text-[#707970]"
              />
              <input
                id="login-email"
                className="w-full rounded-[10px] border border-[#E3E0D7] bg-white py-2.5 pr-3 pl-[38px] text-[13px] text-[#303A34] outline-none focus:border-[#B96852] focus:ring-2 focus:ring-[#B96852]/20"
                type="email"
                value={email}
                onChange={(e) => setEmail(e.target.value)}
                placeholder="you@example.com"
                autoComplete="email"
                required
              />
            </div>
          </div>

          <div className="flex flex-col gap-1.5">
            <label
              htmlFor="login-password"
              className="text-[11px] font-bold uppercase tracking-wider text-[#707970]"
            >
              Password
            </label>
            <div className="relative flex items-center">
              <Lock
                size={16}
                className="pointer-events-none absolute left-3 text-[#707970]"
              />
              <input
                id="login-password"
                className="w-full rounded-[10px] border border-[#E3E0D7] bg-white py-2.5 pr-10 pl-[38px] text-[13px] text-[#303A34] outline-none focus:border-[#B96852] focus:ring-2 focus:ring-[#B96852]/20"
                type={showPassword ? "text" : "password"}
                value={password}
                onChange={(e) => setPassword(e.target.value)}
                placeholder="Enter your password"
                autoComplete="current-password"
                required
                minLength={6}
              />
              <button
                type="button"
                className="absolute right-2 grid place-items-center rounded-lg p-1.5 text-[#707970] hover:bg-[#EAECE5] hover:text-[#303A34]"
                onClick={() => setShowPassword((v) => !v)}
                aria-label={showPassword ? "Hide password" : "Show password"}
              >
                {showPassword ? <EyeOff size={16} /> : <Eye size={16} />}
              </button>
            </div>
          </div>

          {error && (
            <div className="flex items-start gap-2 rounded-xl border border-[#C66B62]/30 bg-[#C66B62]/10 px-3.5 py-2.5 text-[13px] font-semibold text-[#9f4a42]">
              <AlertCircle size={16} className="mt-0.5 shrink-0" />
              <span>{error}</span>
            </div>
          )}

          <button
            className="mt-1 inline-flex w-full items-center justify-center gap-2 rounded-[10px] border border-[#B96852] bg-[#B96852] px-4 py-3 text-[15px] font-semibold text-white transition-colors hover:bg-[#A65340] disabled:cursor-not-allowed disabled:opacity-50"
            type="submit"
            disabled={busy}
          >
            {busy ? "Logging in…" : "Log in"}
            {!busy && <ArrowRight size={16} />}
          </button>
        </form>

        <p className="mt-5 text-center text-[13px] text-[#707970]">
          Don&apos;t have an account?{" "}
          <Link
            href="/signup"
            className="font-semibold text-[#B96852] hover:text-[#A65340]"
          >
            Sign up
          </Link>
        </p>
      </motion.div>
    </main>
  );
}