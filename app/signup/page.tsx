"use client";

import { useMemo, useState } from "react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { motion } from "motion/react";
import {
  AlertCircle,
  ArrowRight,
  Check,
  CheckCircle2,
  Eye,
  EyeOff,
  Lock,
  Mail,
  ShieldCheck,
  User,
  X,
} from "lucide-react";
import { useAuth } from "@/components/AuthProvider";
import { checkPassword, PASSWORD_RULES } from "@/lib/password";
import KnightLogo from "@/components/KnightLogo";

export default function SignupPage() {
  const router = useRouter();
  const { signUp } = useAuth();

  const [username, setUsername] = useState("");
  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [confirmPassword, setConfirmPassword] = useState("");
  const [showPassword, setShowPassword] = useState(false);

  const [error, setError] = useState<string | null>(null);
  const [success, setSuccess] = useState<string | null>(null);
  const [busy, setBusy] = useState(false);

  const strength = useMemo(() => checkPassword(password), [password]);

  const passwordsMatch =
    confirmPassword.length > 0 && password === confirmPassword;

  const canSubmit =
    !busy &&
    username.trim().length >= 2 &&
    email.trim().length > 0 &&
    strength.isStrong &&
    passwordsMatch;

  async function handleSignup(e: React.FormEvent) {
    e.preventDefault();
    setError(null);
    setSuccess(null);

    const trimmedUsername = username.trim();

    if (trimmedUsername.length < 2) {
      setError("Username must be at least 2 characters.");
      return;
    }

    if (!/^[a-zA-Z0-9_]+$/.test(trimmedUsername)) {
      setError("Username can only contain letters, numbers, and underscores.");
      return;
    }

    if (!strength.isStrong) {
      setError(
        "Please choose a strong password that meets all the requirements.",
      );
      return;
    }

    if (password !== confirmPassword) {
      setError("Passwords do not match.");
      return;
    }

    setBusy(true);
    const res = await signUp(email.trim(), password, trimmedUsername);
    setBusy(false);

    if (res.error) {
      setError(res.error);
      return;
    }

    // If Supabase requires email confirmation, no session is created yet —
    // show a banner instead of navigating (AuthGate would bounce back to
    // /login with no explanation otherwise).
    if (res.needsConfirmation) {
      setSuccess(
        "Account created. Check your email (including spam/junk) for the confirmation link.",
      );
      setPassword("");
      setConfirmPassword("");
      return;
    }

    router.replace("/");
  }

  return (
    <main className="grid min-h-[calc(100dvh-63px)] place-items-center px-4 pt-8 pb-16 sm:px-5">
      <motion.div
        className="w-full max-w-[450px] rounded-[18px] border border-[#E3E0D7] bg-white px-5 pt-8 pb-6 shadow-[0_10px_30px_rgba(48,58,52,0.07)] sm:px-7"
        initial={{ opacity: 0, y: 14 }}
        animate={{ opacity: 1, y: 0 }}
        transition={{ duration: 0.28 }}
      >
        <div className="mb-6 text-center">
          <div className="mx-auto mb-3 flex items-center justify-center">
            <KnightLogo size={48} />
          </div>
          <h1 className="mb-2 text-[26px] font-bold tracking-tight text-[#303A34]">
            Create account
          </h1>
          <p className="text-[13.5px] leading-relaxed text-[#707970]">
            Save your Move Theory progress, custom openings, and review schedule
            across devices.
          </p>
        </div>

        <form className="flex flex-col gap-3.5" onSubmit={handleSignup}>
          <div className="flex flex-col gap-1.5">
            <label
              htmlFor="signup-username"
              className="text-[11px] font-bold uppercase tracking-wider text-[#707970]"
            >
              Username
            </label>
            <div className="relative flex items-center">
              <User
                size={16}
                className="pointer-events-none absolute left-3 text-[#707970]"
              />
              <input
                id="signup-username"
                className="w-full rounded-[10px] border border-[#E3E0D7] bg-white py-2.5 pr-3 pl-[38px] text-[13px] text-[#303A34] outline-none focus:border-[#B96852] focus:ring-2 focus:ring-[#B96852]/20"
                type="text"
                value={username}
                onChange={(e) => setUsername(e.target.value)}
                placeholder="e.g. magnus_c"
                autoComplete="username"
                required
                minLength={2}
              />
            </div>
          </div>

          <div className="flex flex-col gap-1.5">
            <label
              htmlFor="signup-email"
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
                id="signup-email"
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
              htmlFor="signup-password"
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
                id="signup-password"
                className="w-full rounded-[10px] border border-[#E3E0D7] bg-white py-2.5 pr-10 pl-[38px] text-[13px] text-[#303A34] outline-none focus:border-[#B96852] focus:ring-2 focus:ring-[#B96852]/20"
                type={showPassword ? "text" : "password"}
                value={password}
                onChange={(e) => setPassword(e.target.value)}
                placeholder="Create a strong password"
                autoComplete="new-password"
                required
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

            <div className="mt-1">
              <div className="mb-1 flex items-center justify-between text-[12px]">
                <span className="flex items-center gap-1.5 font-semibold text-[#707970]">
                  <ShieldCheck size={14} />
                  Password strength
                </span>
                <span className="font-bold" style={{ color: strength.color }}>
                  {password.length === 0 ? "—" : strength.label}
                </span>
              </div>
              <div className="h-2 overflow-hidden rounded-full border border-[#E3E0D7] bg-[#EAECE5]">
                <div
                  className="h-full rounded-full transition-all duration-300"
                  style={{
                    width: `${(strength.score / strength.maxScore) * 100}%`,
                    backgroundColor: strength.color,
                  }}
                />
              </div>
            </div>

            <ul className="mt-2 grid grid-cols-1 gap-1 rounded-xl border border-[#E3E0D7] bg-[#F6F4EE] p-2.5">
              {PASSWORD_RULES.map((rule) => {
                const ok = strength.checks[rule.key];
                return (
                  <li
                    key={rule.key}
                    className={`flex items-center gap-1.5 text-[12px] ${
                      ok ? "text-[#4f644d]" : "text-[#707970]"
                    }`}
                  >
                    {ok ? (
                      <Check size={13} className="shrink-0" />
                    ) : (
                      <X size={13} className="shrink-0" />
                    )}
                    <span>{rule.label}</span>
                  </li>
                );
              })}
            </ul>
          </div>

          <div className="flex flex-col gap-1.5">
            <label
              htmlFor="signup-confirm"
              className="text-[11px] font-bold uppercase tracking-wider text-[#707970]"
            >
              Confirm password
            </label>
            <div className="relative flex items-center">
              <Lock
                size={16}
                className="pointer-events-none absolute left-3 text-[#707970]"
              />
              <input
                id="signup-confirm"
                className={`w-full rounded-[10px] border bg-white py-2.5 pr-3 pl-[38px] text-[13px] text-[#303A34] outline-none focus:ring-2 ${
                  confirmPassword.length === 0
                    ? "border-[#E3E0D7] focus:border-[#B96852] focus:ring-[#B96852]/20"
                    : passwordsMatch
                      ? "border-[#829580]/60 focus:border-[#829580] focus:ring-[#829580]/20"
                      : "border-[#C66B62]/60 focus:border-[#C66B62] focus:ring-[#C66B62]/20"
                }`}
                type={showPassword ? "text" : "password"}
                value={confirmPassword}
                onChange={(e) => setConfirmPassword(e.target.value)}
                placeholder="Re-enter password"
                autoComplete="new-password"
                required
              />
            </div>
            {confirmPassword.length > 0 && !passwordsMatch && (
              <p className="text-[12px] font-semibold text-[#C66B62]">
                Passwords do not match.
              </p>
            )}
            {passwordsMatch && (
              <p className="flex items-center gap-1 text-[12px] font-semibold text-[#4f644d]">
                <Check size={13} />
                Passwords match.
              </p>
            )}
          </div>

          {error && (
            <div className="flex items-start gap-2 rounded-xl border border-[#C66B62]/30 bg-[#C66B62]/10 px-3.5 py-2.5 text-[13px] font-semibold text-[#9f4a42]">
              <AlertCircle size={16} className="mt-0.5 shrink-0" />
              <span>{error}</span>
            </div>
          )}

          {success && (
            <div className="flex items-start gap-2 rounded-xl border border-[#829580]/40 bg-[#829580]/15 px-3.5 py-2.5 text-[13px] font-semibold text-[#4f644d]">
              <CheckCircle2 size={16} className="mt-0.5 shrink-0" />
              <span>{success}</span>
            </div>
          )}

          <button
            className="mt-1 inline-flex w-full items-center justify-center gap-2 rounded-[10px] border border-[#B96852] bg-[#B96852] px-4 py-3 text-[15px] font-semibold text-white transition-colors hover:bg-[#A65340] disabled:cursor-not-allowed disabled:opacity-50"
            type="submit"
            disabled={!canSubmit}
          >
            {busy ? "Creating account…" : "Create account"}
            {!busy && <ArrowRight size={16} />}
          </button>
        </form>

        <p className="mt-5 text-center text-[13px] text-[#707970]">
          Already have an account?{" "}
          <Link
            href="/login"
            className="font-semibold text-[#B96852] hover:text-[#A65340]"
          >
            Log in
          </Link>
        </p>
      </motion.div>
    </main>
  );
}