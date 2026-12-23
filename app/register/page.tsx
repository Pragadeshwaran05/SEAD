
"use client";

import { useState } from "react";
import Link from "next/link";
import {
  GraduationCap,
  Users,
  Building2,
  BookOpen,
  ArrowLeft,
  ArrowRight,
  UserPlus,
} from "lucide-react";

const roles = [
  {
    name: "Student",
    icon: GraduationCap,
    description: "Explore research and internships",
  },
  {
    name: "Mentor",
    icon: Users,
    description: "Guide student research projects",
  },
  {
    name: "Industry Expert",
    icon: Building2,
    description: "Share industry knowledge",
  },
  {
    name: "College",
    icon: BookOpen,
    description: "Support institutional research",
  },
];

export default function RegisterPage() {
  const [role, setRole] = useState("Student");
  const [showPassword, setShowPassword] = useState(false);

  const [fullName, setFullName] = useState("");
  const [email, setEmail] = useState("");
  const [phone, setPhone] = useState("");
  const [institution, setInstitution] = useState("");
  const [password, setPassword] = useState("");

  const [agreed, setAgreed] = useState(false);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState("");
  const [success, setSuccess] = useState("");

  async function handleSubmit(e: React.FormEvent<HTMLFormElement>) {
    e.preventDefault();

    setError("");
    setSuccess("");

    if (!agreed) {
      setError("Please agree to the SEAD terms and privacy policy.");
      return;
    }

    setLoading(true);

    try {
      const response = await fetch("/api/auth/register", {
        method: "POST",
        headers: {
          "Content-Type": "application/json",
        },
        body: JSON.stringify({
          fullName,
          email,
          phone,
          institution,
          password,
          role,
        }),
      });

      const data = await response.json();

      if (!response.ok) {
        setError(data.message || "Registration failed. Please try again.");
        return;
      }

      setSuccess("Your SEAD account has been created successfully!");

      setTimeout(() => {
        window.location.href = "/login";
      }, 1500);
    } catch {
      setError("Unable to connect to the server. Please try again.");
    } finally {
      setLoading(false);
    }
  }

  return (
    <main className="min-h-screen bg-[#F8F6F0]">

      {/* HEADER */}
      <header className="bg-[#202B2F] px-6 py-4 text-white shadow-lg">
        <div className="mx-auto flex max-w-7xl items-center justify-between">
          <Link href="/" className="flex items-center gap-2">
            <GraduationCap size={38} className="text-[#E5A52E]" />
            <span className="text-3xl font-extrabold">SEAD</span>
          </Link>

          <Link
            href="/"
            className="flex items-center gap-2 text-sm text-gray-300 hover:text-[#E5A52E]"
          >
            <ArrowLeft size={17} /> Back to Home
          </Link>
        </div>
      </header>

      {/* REGISTRATION */}
      <section className="px-5 py-12">
        <div className="mx-auto max-w-5xl">

          <div className="mb-9 text-center">
            <div className="mx-auto mb-4 flex h-16 w-16 items-center justify-center rounded-2xl bg-[#E5A52E]">
              <UserPlus size={32} className="text-[#202B2F]" />
            </div>

            <p className="font-bold uppercase tracking-widest text-[#087F83]">
              Join the SEAD Community
            </p>

            <h1 className="mt-3 text-3xl font-extrabold text-[#202B2F] sm:text-4xl">
              Create Your Account
            </h1>

            <p className="mt-3 text-[#536166]">
              Register and become part of a collaborative research ecosystem.
            </p>
          </div>

          <div className="grid overflow-hidden rounded-3xl border border-[#D9DFDA] bg-white shadow-xl lg:grid-cols-5">

            {/* LEFT PANEL */}
            <div className="bg-[#202B2F] p-8 text-white lg:col-span-2 lg:p-10">
              <GraduationCap size={48} className="text-[#E5A52E]" />

              <h2 className="mt-7 text-2xl font-bold">
                Welcome to SEAD
              </h2>

              <p className="mt-4 leading-7 text-gray-300">
                Connect with researchers, mentors, colleges and industry
                experts to transform research ideas into meaningful outcomes.
              </p>

              <div className="mt-9 space-y-5">
                {[
                  "Research collaboration",
                  "Expert mentor connections",
                  "Industry-linked internships",
                  "Innovation opportunities",
                ].map((item) => (
                  <div key={item} className="flex items-center gap-3">
                    <span className="flex h-6 w-6 items-center justify-center rounded-full bg-[#087F83] text-sm">
                      ✓
                    </span>
                    <span className="text-sm text-gray-200">{item}</span>
                  </div>
                ))}
              </div>

              <div className="mt-12 rounded-xl border border-[#526166] bg-[#293A3E] p-5">
                <p className="font-semibold text-[#E5A52E]">
                  One Platform. Multiple Opportunities.
                </p>
                <p className="mt-2 text-sm text-gray-300">
                  Discover. Collaborate. Innovate.
                </p>
              </div>
            </div>

            {/* RIGHT PANEL */}
            <div className="p-7 lg:col-span-3 lg:p-10">

              <h2 className="text-xl font-bold text-[#202B2F]">
                Select Your Role
              </h2>

              <p className="mt-2 text-sm text-gray-500">
                Choose the account type that describes you.
              </p>

              {/* ROLE SELECTION */}
              <div className="mt-5 grid grid-cols-2 gap-3 sm:grid-cols-3">
                {roles.map((item) => {
                  const Icon = item.icon;
                  const selected = role === item.name;

                  return (
                    <button
                      key={item.name}
                      type="button"
                      onClick={() => setRole(item.name)}
                      aria-pressed={selected}
                      className={`rounded-xl border-2 p-3 text-left transition ${
                        selected
                          ? "border-[#087F83] bg-[#E4EFEC]"
                          : "border-gray-200 bg-white hover:border-[#E5A52E]"
                      }`}
                    >
                      <Icon
                        size={25}
                        className={selected ? "text-[#087F83]" : "text-[#9A741F]"}
                      />

                      <p className="mt-3 text-sm font-bold text-[#202B2F]">
                        {item.name}
                      </p>

                      <p className="mt-1 text-xs leading-5 text-gray-500">
                        {item.description}
                      </p>
                    </button>
                  );
                })}
              </div>

              {/* REGISTRATION FORM */}
              <form onSubmit={handleSubmit} className="mt-8 space-y-5">

                <div>
                  <label className="mb-2 block text-sm font-semibold text-[#202B2F]">
                    Full Name
                  </label>
                  <input
                    type="text"
                    placeholder="Enter your full name"
                    required
                    autoComplete="name"
                    value={fullName}
                    onChange={(e) => setFullName(e.target.value)}
                    className="w-full rounded-lg border border-gray-300 px-4 py-3 outline-none transition focus:border-[#087F83] focus:ring-2 focus:ring-[#087F83]/20"
                  />
                </div>

                <div>
                  <label className="mb-2 block text-sm font-semibold text-[#202B2F]">
                    Email Address
                  </label>
                  <input
                    type="email"
                    placeholder="example@email.com"
                    required
                    autoComplete="email"
                    value={email}
                    onChange={(e) => setEmail(e.target.value)}
                    className="w-full rounded-lg border border-gray-300 px-4 py-3 outline-none transition focus:border-[#087F83] focus:ring-2 focus:ring-[#087F83]/20"
                  />
                </div>

                <div>
                  <label className="mb-2 block text-sm font-semibold text-[#202B2F]">
                    Phone Number
                  </label>
                  <input
                    type="tel"
                    placeholder="Enter your phone number"
                    required
                    autoComplete="tel"
                    value={phone}
                    onChange={(e) => setPhone(e.target.value)}
                    className="w-full rounded-lg border border-gray-300 px-4 py-3 outline-none transition focus:border-[#087F83] focus:ring-2 focus:ring-[#087F83]/20"
                  />
                </div>

                <div>
                  <label className="mb-2 block text-sm font-semibold text-[#202B2F]">
                    Institution / Organization
                  </label>
                  <input
                    type="text"
                    placeholder="Enter college or organization name"
                    required
                    value={institution}
                    onChange={(e) => setInstitution(e.target.value)}
                    className="w-full rounded-lg border border-gray-300 px-4 py-3 outline-none transition focus:border-[#087F83] focus:ring-2 focus:ring-[#087F83]/20"
                  />
                </div>

                <div>
                  <label className="mb-2 block text-sm font-semibold text-[#202B2F]">
                    Password
                  </label>

                  <div className="relative">
                    <input
                      type={showPassword ? "text" : "password"}
                      placeholder="Create a password"
                      minLength={8}
                      maxLength={128}
                      required
                      autoComplete="new-password"
                      value={password}
                      onChange={(e) => setPassword(e.target.value)}
                      className="w-full rounded-lg border border-gray-300 px-4 py-3 pr-20 outline-none transition focus:border-[#087F83] focus:ring-2 focus:ring-[#087F83]/20"
                    />

                    <button
                      type="button"
                      onClick={() => setShowPassword(!showPassword)}
                      className="absolute right-4 top-1/2 -translate-y-1/2 text-sm font-semibold text-[#087F83]"
                    >
                      {showPassword ? "Hide" : "Show"}
                    </button>
                  </div>

                  <p className="mt-2 text-xs text-gray-500">
                    Use at least 8 characters.
                  </p>
                </div>

                <div className="flex items-start gap-3">
                  <input
                    type="checkbox"
                    checked={agreed}
                    onChange={(e) => setAgreed(e.target.checked)}
                    required
                    className="mt-1 accent-[#087F83]"
                  />
                  <p className="text-sm text-gray-600">
                    I agree to the SEAD terms and privacy policy.
                  </p>
                </div>

                {/* ERROR MESSAGE */}
                {error && (
                  <p
                    role="alert"
                    className="rounded-lg bg-red-50 p-3 text-sm text-red-700"
                  >
                    {error}
                  </p>
                )}

                {/* SUCCESS MESSAGE */}
                {success && (
                  <p
                    role="status"
                    className="rounded-lg bg-green-50 p-3 text-sm text-green-700"
                  >
                    {success}
                  </p>
                )}

                <button
                  type="submit"
                  disabled={loading || !!success}
                  className="flex w-full items-center justify-center gap-2 rounded-xl bg-[#087F83] py-4 font-bold text-white shadow-md transition hover:bg-[#06676A] disabled:cursor-not-allowed disabled:opacity-60"
                >
                  {loading ? "Creating Account..." : success ? "Account Created" : "Create Account"}
                  {!loading && !success && <ArrowRight size={19} />}
                </button>

              </form>

              <p className="mt-7 text-center text-sm text-gray-600">
                Already have an account?{" "}
                <Link
                  href="/login"
                  className="font-bold text-[#087F83] hover:text-[#E5A52E]"
                >
                  Login here
                </Link>
              </p>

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
