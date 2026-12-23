
"use client";

import { useState } from "react";
import Link from "next/link";
import {
  ArrowRight,
  GraduationCap,
  Users,
  Building2,
  Layers,
  FlaskConical,
  BookOpen,
  Cpu,
  Handshake,
  Trophy,
  Lightbulb,
  Menu,
  X,
  Microscope,
  BriefcaseBusiness,
  Globe,
  Sparkles,
  Target,
  Rocket,
} from "lucide-react";

const features = [
  {
    icon: GraduationCap,
    title: "Student Research",
    description:
      "Explore research problems, submit innovative ideas and collaborate on meaningful projects.",
    color: "teal",
  },
  {
    icon: Users,
    title: "Mentor Matching",
    description:
      "Connect with experienced researchers and mentors who guide your research journey.",
    color: "gold",
  },
  {
    icon: Building2,
    title: "Industry Collaboration",
    description:
      "Work with industry experts to solve real-world challenges through research.",
    color: "teal",
  },
  {
    icon: Layers,
    title: "Internship Opportunities",
    description:
      "Gain practical experience through industry-linked internships and projects.",
    color: "gold",
  },
];

const steps = [
  {
    number: "01",
    icon: Lightbulb,
    title: "Submit Research Problem",
    description: "Students submit their research ideas or problem statements.",
  },
  {
    number: "02",
    icon: Cpu,
    title: "AI Analysis",
    description: "AI analyzes the problem and identifies relevant domains and skills.",
  },
  {
    number: "03",
    icon: Users,
    title: "Mentor Matching",
    description: "The platform identifies suitable mentors based on expertise.",
  },
  {
    number: "04",
    icon: Handshake,
    title: "Collaborative Research",
    description: "Students and mentors collaborate with industry partners.",
  },
  {
    number: "05",
    icon: Trophy,
    title: "Research Outcomes",
    description: "Projects lead to practical solutions, publications and innovation.",
  },
];

const domains = [
  "Artificial Intelligence",
  "Machine Learning",
  "Data Science",
  "Healthcare & Biotechnology",
  "Engineering & Technology",
  "Agriculture & Sustainability",
  "Cybersecurity",
  "Business & Management",
];

const roles = [
  {
    icon: GraduationCap,
    title: "Students",
    description: "Submit problems, discover mentors and develop research projects.",
  },
  {
    icon: Users,
    title: "Mentors",
    description: "Guide students, supervise projects and share expertise.",
  },
  {
    icon: Building2,
    title: "Industry Experts",
    description: "Provide real-world challenges and industry opportunities.",
  },
  {
    icon: BookOpen,
    title: "Colleges",
    description: "Support student research and institutional collaboration.",
  },
  {
    icon: Globe,
    title: "SEAD Admin",
    description: "Manage users, projects and platform activities.",
  },
];

export default function Home() {
  const [menuOpen, setMenuOpen] = useState(false);

  const closeMenu = () => setMenuOpen(false);

  return (
    <main className="min-h-screen bg-[#F8F6F0] text-[#202B2F]">

      {/* NAVIGATION */}
      <header className="sticky top-0 z-50 bg-[#202B2F] text-white shadow-xl">
        <div className="mx-auto flex max-w-7xl items-center justify-between px-6 py-4">

          <Link href="/" className="flex items-center gap-2">
            <GraduationCap className="h-11 w-11 text-[#E5A52E]" />
            <span className="text-3xl font-extrabold tracking-wide">
              SEAD
            </span>
            <span className="hidden border-l border-gray-500 pl-3 text-xs leading-5 text-gray-300 sm:block">
              Research & Internship
              <br />
              Collaboration Platform
            </span>
          </Link>

          <nav className="hidden items-center gap-7 text-sm font-semibold lg:flex">
            <a href="#home" className="text-[#E5A52E]">Home</a>
            <a href="#about" className="transition hover:text-[#E5A52E]">About</a>
            <a href="#domains" className="transition hover:text-[#E5A52E]">Research Domains</a>
            <a href="#how-it-works" className="transition hover:text-[#E5A52E]">How It Works</a>
            <a href="#roles" className="transition hover:text-[#E5A52E]">Who We Serve</a>
          </nav>

          <div className="hidden items-center gap-3 lg:flex">
            <Link
              href="/login"
              className="rounded-lg border border-gray-300 px-5 py-2 transition hover:bg-white hover:text-[#202B2F]"
            >
              Login
            </Link>
            <Link
              href="/register"
              className="rounded-lg bg-[#E5A52E] px-5 py-3 font-bold text-[#202B2F] shadow-md transition hover:bg-[#F5BF59]"
            >
              Get Started <ArrowRight className="ml-1 inline" size={17} />
            </Link>
          </div>

          <button
            onClick={() => setMenuOpen(!menuOpen)}
            className="lg:hidden"
            aria-label="Toggle navigation"
          >
            {menuOpen ? <X /> : <Menu />}
          </button>
        </div>

        {menuOpen && (
          <nav className="space-y-4 bg-[#293A3E] px-6 py-5 lg:hidden">
            <a href="#home" onClick={closeMenu} className="block">Home</a>
            <a href="#about" onClick={closeMenu} className="block">About</a>
            <a href="#domains" onClick={closeMenu} className="block">Research Domains</a>
            <a href="#how-it-works" onClick={closeMenu} className="block">How It Works</a>
            <a href="#roles" onClick={closeMenu} className="block">Who We Serve</a>
            <Link href="/login" onClick={closeMenu} className="block">Login</Link>
            <Link href="/register" onClick={closeMenu} className="block font-bold text-[#E5A52E]">Get Started</Link>
          </nav>
        )}
      </header>

      {/* HERO SECTION */}
      <section id="home" className="relative overflow-hidden bg-[#F8F6F0]">
        <div className="absolute -right-32 -top-32 h-96 w-96 rounded-full bg-[#087F83]/10 blur-3xl" />

        <div className="relative mx-auto grid max-w-7xl items-center gap-12 px-6 py-16 lg:grid-cols-2 lg:py-24">

          <div>
            <span className="inline-flex items-center gap-2 rounded-full border border-[#E5A52E]/50 bg-[#F8EBCF] px-4 py-2 text-sm font-bold text-[#76500D]">
              <FlaskConical size={17} />
              Research • Internship • Collaboration
            </span>

            <h1 className="mt-7 text-4xl font-extrabold leading-tight tracking-tight sm:text-5xl lg:text-6xl">
              Turn Research Ideas Into{" "}
              <span className="text-[#087F83]">
                Real-World Impact.
              </span>
            </h1>

            <p className="mt-6 max-w-xl text-lg leading-8 text-[#536166]">
              Connect students with expert mentors and industry partners
              to solve real-world problems through research and internship
              collaborations.
            </p>

            <div className="mt-8 flex flex-wrap gap-4">
              <Link
                href="/projects"
                className="rounded-xl bg-[#087F83] px-7 py-4 font-bold text-white shadow-lg transition hover:-translate-y-1 hover:bg-[#06676A]"
              >
                Explore Projects <ArrowRight className="ml-2 inline" size={19} />
              </Link>

              <Link
                href="/register"
                className="rounded-xl border-2 border-[#E5A52E] bg-white px-7 py-4 font-bold text-[#76500D] transition hover:bg-[#F8EBCF]"
              >
                <Users className="mr-2 inline" size={19} />
                Join SEAD
              </Link>
            </div>

            <div className="mt-10 grid grid-cols-3 gap-5 border-t border-[#D9DFDA] pt-7">
              <div>
                <p className="text-3xl font-extrabold text-[#087F83]">05</p>
                <p className="mt-1 text-sm text-[#536166]">Platform Roles</p>
              </div>
              <div>
                <p className="text-3xl font-extrabold text-[#087F83]">AI</p>
                <p className="mt-1 text-sm text-[#536166]">Mentor Matching</p>
              </div>
              <div>
                <p className="text-3xl font-extrabold text-[#087F83]">360°</p>
                <p className="mt-1 text-sm text-[#536166]">Collaboration</p>
              </div>
            </div>
          </div>

          <div className="relative">
            <div className="absolute -inset-3 rounded-[2rem] bg-gradient-to-br from-[#087F83]/30 via-[#E5A52E]/20 to-transparent blur-xl" />

            <div className="relative overflow-hidden rounded-[2rem] border-4 border-white shadow-2xl">
              <img
                src="https://images.unsplash.com/photo-1522071820081-009f0129c71c?auto=format&fit=crop&w=1200&q=85"
                alt="Students collaborating on research"
                className="h-[380px] w-full object-cover sm:h-[470px]"
              />
              <div className="absolute inset-0 bg-gradient-to-t from-[#202B2F]/60 via-transparent to-transparent" />

              <div className="absolute bottom-6 left-6 right-6 rounded-xl border border-white/30 bg-[#202B2F]/90 p-4 text-white shadow-xl backdrop-blur-md">
                <div className="flex items-center gap-3">
                  <div className="rounded-lg bg-[#E5A52E] p-2">
                    <Sparkles className="text-[#202B2F]" />
                  </div>
                  <div>
                    <p className="font-bold">Ideas. Research. Innovation.</p>
                    <p className="text-sm text-gray-300">
                      Building connections that matter.
                    </p>
                  </div>
                </div>
              </div>
            </div>
          </div>

        </div>
      </section>

      {/* ABOUT / FEATURES */}
      <section id="about" className="bg-[#F1EFE7] py-20">
        <div className="mx-auto max-w-7xl px-6">

          <div className="mx-auto mb-12 max-w-3xl text-center">
            <p className="font-bold uppercase tracking-widest text-[#087F83]">
              Welcome to SEAD
            </p>
            <h2 className="mt-3 text-3xl font-extrabold sm:text-4xl">
              One Platform. Multiple Opportunities.
            </h2>
            <p className="mt-5 leading-8 text-[#536166]">
              SEAD brings students, research mentors, industries and
              educational institutions together in one collaborative
              research ecosystem.
            </p>
          </div>

          <div className="grid gap-6 sm:grid-cols-2 lg:grid-cols-4">
            {features.map((feature, index) => {
              const Icon = feature.icon;
              const gold = feature.color === "gold";

              return (
                <div
                  key={feature.title}
                  className="group rounded-2xl border border-[#D6DDD8] bg-[#FFFEFA] p-7 shadow-md transition hover:-translate-y-2 hover:border-[#087F83] hover:shadow-xl"
                >
                  <div className={`mb-6 flex h-14 w-14 items-center justify-center rounded-xl shadow-sm ${
                    gold
                      ? "bg-[#E5A52E] text-[#202B2F]"
                      : "bg-[#087F83] text-white"
                  }`}>
                    <Icon size={29} />
                  </div>

                  <h3 className="text-xl font-bold text-[#202B2F]">
                    {feature.title}
                  </h3>
                  <p className="mt-3 leading-7 text-[#536166]">
                    {feature.description}
                  </p>

                  <ArrowRight className="mt-6 text-[#087F83] transition group-hover:translate-x-2" />
                </div>
              );
            })}
          </div>
        </div>
      </section>

      {/* RESEARCH DOMAINS */}
      <section id="domains" className="bg-[#E4EFEC] py-20">
        <div className="mx-auto max-w-7xl px-6">

          <div className="text-center">
            <p className="font-bold uppercase tracking-widest text-[#087F83]">
              Discover Opportunities
            </p>
            <h2 className="mt-3 text-3xl font-extrabold sm:text-4xl">
              Explore Research Domains
            </h2>
            <p className="mt-4 text-[#536166]">
              Discover interdisciplinary research opportunities across different fields.
            </p>
          </div>

          <div className="mt-12 grid gap-5 sm:grid-cols-2 lg:grid-cols-4">
            {domains.map((domain) => (
              <div
                key={domain}
                className="rounded-xl border border-[#C1D8D2] bg-[#FFFEFA] p-6 shadow-sm transition hover:-translate-y-1 hover:border-[#087F83] hover:shadow-lg"
              >
                <Microscope className="mb-4 text-[#087F83]" size={30} />
                <h3 className="font-bold text-[#202B2F]">{domain}</h3>
                <p className="mt-2 text-sm text-[#657276]">
                  Research, discover and innovate.
                </p>
              </div>
            ))}
          </div>
        </div>
      </section>

      {/* HOW SEAD WORKS */}
      <section id="how-it-works" className="bg-[#F8F6F0] py-20">
        <div className="mx-auto max-w-7xl px-6">

          <div className="text-center">
            <p className="font-bold uppercase tracking-widest text-[#087F83]">
              The SEAD Journey
            </p>
            <h2 className="mt-3 text-3xl font-extrabold sm:text-4xl">
              How SEAD Works
            </h2>
            <p className="mt-4 text-[#536166]">
              A simple and structured research journey from idea to impact.
            </p>
          </div>

          <div className="mt-14 grid gap-6 sm:grid-cols-2 lg:grid-cols-5">
            {steps.map((step) => {
              const Icon = step.icon;

              return (
                <div
                  key={step.number}
                  className="rounded-2xl border border-[#B9DAD5] bg-[#EAF3F1] p-6 text-center shadow-sm transition hover:-translate-y-1 hover:shadow-lg"
                >
                  <span className="mx-auto flex h-12 w-12 items-center justify-center rounded-full bg-[#E5A52E] font-extrabold text-[#202B2F] shadow-md">
                    {step.number}
                  </span>

                  <Icon className="mx-auto my-5 text-[#087F83]" size={39} />

                  <h3 className="font-bold text-[#202B2F]">{step.title}</h3>
                  <p className="mt-3 text-sm leading-6 text-[#536166]">
                    {step.description}
                  </p>
                </div>
              );
            })}
          </div>
        </div>
      </section>

      {/* WHO WE SERVE */}
      <section id="roles" className="bg-[#202B2F] py-20 text-white">
        <div className="mx-auto max-w-7xl px-6">

          <div className="text-center">
            <p className="font-bold uppercase tracking-widest text-[#E5A52E]">
              A Connected Ecosystem
            </p>
            <h2 className="mt-3 text-3xl font-extrabold sm:text-4xl">
              Who Can Be Part of SEAD?
            </h2>
            <p className="mx-auto mt-5 max-w-2xl leading-7 text-gray-300">
              SEAD brings together all the key participants needed
              to create a collaborative research environment.
            </p>
          </div>

          <div className="mt-12 grid gap-5 sm:grid-cols-2 lg:grid-cols-5">
            {roles.map((role) => {
              const Icon = role.icon;

              return (
                <div
                  key={role.title}
                  className="rounded-2xl border border-[#43585B] bg-[#293A3E] p-6 text-center transition hover:-translate-y-1 hover:border-[#E5A52E] hover:shadow-lg"
                >
                  <Icon className="mx-auto mb-5 text-[#E5A52E]" size={39} />
                  <h3 className="font-bold">{role.title}</h3>
                  <p className="mt-3 text-sm leading-6 text-gray-300">
                    {role.description}
                  </p>
                </div>
              );
            })}
          </div>

          <div className="mt-12 text-center">
            <Link
              href="/register"
              className="inline-flex items-center rounded-xl bg-[#E5A52E] px-8 py-4 font-bold text-[#202B2F] shadow-lg transition hover:bg-[#F5BF59]"
            >
              Become Part of SEAD <ArrowRight className="ml-2" size={19} />
            </Link>
          </div>
        </div>
      </section>

      {/* CALL TO ACTION */}
      <section className="bg-[#E4EFEC] px-6 py-20">
        <div className="mx-auto max-w-4xl rounded-3xl border border-[#C1D8D2] bg-[#FFFEFA] px-8 py-14 text-center shadow-lg sm:px-14">

          <div className="mx-auto mb-5 flex h-16 w-16 items-center justify-center rounded-2xl bg-[#E5A52E]">
            <Rocket className="text-[#202B2F]" size={33} />
          </div>

          <h2 className="text-3xl font-extrabold sm:text-4xl">
            Have a Research Idea?
          </h2>

          <p className="mx-auto mt-5 max-w-2xl leading-7 text-[#536166]">
            Bring your ideas to life. Connect with mentors, collaborate
            with industry experts and explore research opportunities through SEAD.
          </p>

          <Link
            href="/register"
            className="mt-8 inline-flex items-center rounded-xl bg-[#087F83] px-8 py-4 font-bold text-white shadow-md transition hover:bg-[#06676A]"
          >
            Get Started Today <ArrowRight className="ml-2" size={19} />
          </Link>
        </div>
      </section>

      {/* FOOTER */}
      <footer className="bg-[#172226] py-14 text-white">
        <div className="mx-auto grid max-w-7xl gap-10 px-6 sm:grid-cols-2 lg:grid-cols-4">

          <div>
            <div className="flex items-center gap-2">
              <GraduationCap className="text-[#E5A52E]" size={39} />
              <span className="text-3xl font-extrabold">SEAD</span>
            </div>

            <p className="mt-5 max-w-xs text-sm leading-7 text-gray-400">
              Research & Internship Collaboration Platform.
              Connecting students, mentors, industries and innovation.
            </p>
          </div>

          <div>
            <h3 className="mb-5 font-bold text-[#E5A52E]">Quick Links</h3>
            <div className="space-y-3 text-sm text-gray-300">
              <a href="#home" className="block hover:text-[#E5A52E]">Home</a>
              <a href="#about" className="block hover:text-[#E5A52E]">About SEAD</a>
              <a href="#domains" className="block hover:text-[#E5A52E]">Research Domains</a>
              <a href="#how-it-works" className="block hover:text-[#E5A52E]">How It Works</a>
            </div>
          </div>

          <div>
            <h3 className="mb-5 font-bold text-[#E5A52E]">Platform</h3>
            <div className="space-y-3 text-sm text-gray-300">
              <Link href="/projects" className="block hover:text-[#E5A52E]">Explore Projects</Link>
              <Link href="/register" className="block hover:text-[#E5A52E]">Join SEAD</Link>
              <Link href="/login" className="block hover:text-[#E5A52E]">Login</Link>
            </div>
          </div>

          <div>
            <h3 className="mb-5 font-bold text-[#E5A52E]">Our Mission</h3>
            <p className="text-sm leading-7 text-gray-400">
              Connecting academic knowledge with practical research
              and industry innovation.
            </p>
          </div>
        </div>

        <div className="mx-auto mt-12 max-w-7xl border-t border-gray-700 px-6 pt-6 text-center text-sm text-gray-400">
        © 2026 SEAD. All rights reserved.
        </div>
      </footer>

    </main>
  );
}