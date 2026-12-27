
"use client";

import { useState } from "react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import {
  GraduationCap, Mail, LockKeyhole, Eye, EyeOff,
  ArrowRight, ArrowLeft, ShieldCheck, Sparkles,
} from "lucide-react";

const IMPLEMENTED_DESTINATIONS: Record<string, { dashboard: string; prefix: string }> = {
  student: { dashboard: "/student/dashboard", prefix: "/student" },
  researcher: { dashboard: "/researcher/dashboard", prefix: "/researcher" },
  admin: { dashboard: "/admin/dashboard", prefix: "/admin" },
};

function resolveDestination(role: unknown): string | null {
  const normalized = typeof role === "string" ? role.trim().toLowerCase() : "";
  const portal = IMPLEMENTED_DESTINATIONS[normalized];
  if (!portal) {
    return null;
  }

  if (typeof window !== "undefined") {
    const nextParam = new URLSearchParams(window.location.search).get("next");
    if (
      nextParam &&
      nextParam.startsWith("/") &&
      !nextParam.startsWith("//") &&
      !nextParam.includes("\\") &&
      (nextParam === portal.prefix || nextParam.startsWith(`${portal.prefix}/`))
    ) {
      return nextParam;
    }
  }

  return portal.dashboard;
}

export default function LoginPage() {
  const router = useRouter();

  const [showPassword, setShowPassword] = useState(false);
  const [rememberMe, setRememberMe] = useState(false);
  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [error, setError] = useState("");
  const [loading, setLoading] = useState(false);

  async function handleSubmit(e: React.FormEvent<HTMLFormElement>) {
    e.preventDefault();
    setError("");
    setLoading(true);

    try {
      const response = await fetch("/api/auth/login", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        credentials: "same-origin",
        cache: "no-store",
        body: JSON.stringify({ email, password, rememberMe }),
      });

      const data = await response.json();

      if (!response.ok || !data?.success || !data?.user?.role) {
        setError(data?.message || "Login failed. Please try again.");
        return;
      }

      const role = String(data.user.role).trim().toLowerCase();
      const destination = resolveDestination(role);

      if (!destination) {
        setError(
          `Signed in as ${role.replaceAll("_", " ")}, but the dashboard for this role is not available yet.`
        );
        return;
      }

      // Use a full document navigation after Set-Cookie so Next.js does not serve
      // a stale pre-login App Shell / Router Cache redirect, and refresh router state.
      router.refresh();
      window.location.replace(destination);
    } catch {
      setError("Unable to connect. Please try again.");
    } finally {
      setLoading(false);
    }
  }

  return (
    <main className="min-h-screen bg-[#F8F6F0] text-[#202B2F]">
      <header className="bg-[#202B2F] px-6 py-4 text-white shadow-lg">
        <div className="mx-auto flex max-w-7xl items-center justify-between">
          <Link href="/" className="flex items-center gap-2">
            <GraduationCap size={40} className="text-[#E5A52E]" />
            <span className="text-3xl font-extrabold tracking-wide">SEAD</span>
          </Link>
          <Link href="/" className="flex items-center gap-2 text-sm text-gray-300 hover:text-[#E5A52E]">
            <ArrowLeft size={17} /> Back to Home
          </Link>
        </div>
      </header>

      <section className="flex min-h-[calc(100vh-145px)] items-center justify-center px-5 py-12">
        <div className="grid w-full max-w-5xl overflow-hidden rounded-3xl border border-[#D9DFDA] bg-white shadow-2xl lg:grid-cols-2">
          <div className="relative flex flex-col justify-between overflow-hidden bg-[#202B2F] p-9 text-white lg:p-12">
            <div className="absolute -right-20 -top-20 h-64 w-64 rounded-full bg-[#087F83]/20 blur-3xl" />
            <div className="relative">
              <div className="flex h-16 w-16 items-center justify-center rounded-2xl bg-[#E5A52E]">
                <GraduationCap size={38} className="text-[#202B2F]" />
              </div>
              <p className="mt-9 text-sm font-bold uppercase tracking-widest text-[#E5A52E]">Welcome Back</p>
              <h1 className="mt-4 text-4xl font-extrabold leading-tight">
                Continue Your
                <span className="block text-[#20A5A2]">Research Journey.</span>
              </h1>
              <p className="mt-6 leading-8 text-gray-300">
                Sign in to SEAD and continue collaborating with students,
                mentors, colleges and industry experts.
              </p>
            </div>

            <div className="relative mt-12 space-y-5">
              <div className="flex items-center gap-4">
                <div className="rounded-xl bg-[#087F83] p-3"><ShieldCheck size={23} /></div>
                <div>
                  <p className="font-semibold">Secure Access</p>
                  <p className="text-sm text-gray-400">Your research workspace</p>
                </div>
              </div>
              <div className="flex items-center gap-4">
                <div className="rounded-xl bg-[#E5A52E] p-3 text-[#202B2F]"><Sparkles size={23} /></div>
                <div>
                  <p className="font-semibold">Research Collaboration</p>
                  <p className="text-sm text-gray-400">Connect, collaborate and innovate</p>
                </div>
              </div>
              <div className="mt-8 rounded-xl border border-[#526166] bg-[#293A3E] p-5">
                <p className="font-semibold text-[#E5A52E]">SEAD – Research & Internship Platform</p>
                <p className="mt-2 text-sm text-gray-300">One Platform. Multiple Opportunities.</p>
              </div>
            </div>
          </div>

          <div className="flex flex-col justify-center p-8 sm:p-12">
            <div className="mb-8">
              <p className="font-bold uppercase tracking-widest text-[#087F83]">Account Login</p>
              <h2 className="mt-3 text-3xl font-extrabold">Sign In to SEAD</h2>
              <p className="mt-3 text-sm leading-6 text-gray-500">
                Enter your registered email and password to access your account.
              </p>
            </div>

            <form onSubmit={handleSubmit} className="space-y-6">
              <div>
                <label className="mb-2 block text-sm font-semibold">Email Address</label>
                <div className="relative">
                  <Mail size={19} className="absolute left-4 top-1/2 -translate-y-1/2 text-[#087F83]" />
                  <input
                    type="email"
                    placeholder="Enter your email address"
                    required
                    autoComplete="email"
                    value={email}
                    onChange={(e) => setEmail(e.target.value)}
                    className="w-full rounded-xl border border-gray-300 bg-[#FFFEFA] py-4 pl-12 pr-4 outline-none transition focus:border-[#087F83] focus:ring-2 focus:ring-[#087F83]/20"
                  />
                </div>
              </div>

              <div>
                <label className="mb-2 block text-sm font-semibold">Password</label>
                <div className="relative">
                  <LockKeyhole size={19} className="absolute left-4 top-1/2 -translate-y-1/2 text-[#087F83]" />
                  <input
                    type={showPassword ? "text" : "password"}
                    placeholder="Enter your password"
                    required
                    autoComplete="current-password"
                    value={password}
                    onChange={(e) => setPassword(e.target.value)}
                    className="w-full rounded-xl border border-gray-300 bg-[#FFFEFA] py-4 pl-12 pr-12 outline-none transition focus:border-[#087F83] focus:ring-2 focus:ring-[#087F83]/20"
                  />
                  <button
                    type="button"
                    onClick={() => setShowPassword(!showPassword)}
                    aria-label={showPassword ? "Hide password" : "Show password"}
                    className="absolute right-4 top-1/2 -translate-y-1/2 text-gray-500 hover:text-[#087F83]"
                  >
                    {showPassword ? <EyeOff size={20} /> : <Eye size={20} />}
                  </button>
                </div>
              </div>

              <div className="flex flex-wrap items-center justify-between gap-3 text-sm">
                <label className="flex cursor-pointer items-center gap-2 text-gray-600">
                  <input
                    type="checkbox"
                    checked={rememberMe}
                    onChange={(e) => setRememberMe(e.target.checked)}
                    className="h-4 w-4 accent-[#087F83]"
                  />
                  Remember me
                </label>
                <Link href="/forgot-password" className="font-semibold text-[#087F83] hover:text-[#E5A52E]">
                  Forgot Password?
                </Link>
              </div>

              {error && (
                <p role="alert" className="rounded-lg bg-red-50 p-3 text-sm text-red-700">
                  {error}
                </p>
              )}

              <button
                type="submit"
                disabled={loading}
                className="flex w-full items-center justify-center gap-2 rounded-xl bg-[#087F83] py-4 font-bold text-white shadow-md transition hover:-translate-y-1 hover:bg-[#06676A] disabled:cursor-not-allowed disabled:opacity-60"
              >
                {loading ? "Signing in..." : "Login to SEAD"}
                {!loading && <ArrowRight size={19} />}
              </button>
            </form>

            <div className="mt-9 border-t border-gray-200 pt-7 text-center">
              <p className="text-sm text-gray-600">Don&apos;t have an account?</p>
              <Link href="/register" className="mt-3 inline-flex items-center gap-2 font-bold text-[#087F83] transition hover:text-[#E5A52E]">
                Create a New Account <ArrowRight size={17} />
              </Link>
            </div>
          </div>
        </div>
      </section>

      <footer className="bg-[#172226] px-6 py-5 text-center text-sm text-gray-400">
        © 2026 SEAD. All rights reserved.
      </footer>
    </main>
  );
}
