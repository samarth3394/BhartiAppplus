"use client";

import React, { useState } from "react";
import Link from "next/link";
import {
  Activity,
  ArrowRight,
  ArrowUpRight,
  Bug,
  Check,
  Cpu,
  GitBranch,
  Layers,
  Map,
  Menu,
  Minus,
  Plus,
  Server,
  Sparkles,
  Terminal,
  X,
  Zap,
} from "lucide-react";

/* ═══════════════════════════════════════════════════════════════
   1. NAVBAR (CLEAN WHITE GLASS + STRIPE VIOLET ACCENT)
   ═══════════════════════════════════════════════════════════════ */
function Navbar() {
  const [mobileOpen, setMobileOpen] = useState(false);

  return (
    <header className="sticky top-0 z-40 bg-white/85 backdrop-blur-md border-b border-slate-200/70">
      <div className="max-w-[1200px] mx-auto px-4 sm:px-8 h-16 flex items-center justify-between">
        <Link href="/" className="flex items-center gap-2.5 shrink-0">
          <div className="w-8 h-8 rounded-lg bg-[#111214] flex items-center justify-center">
            <span className="font-mono font-bold text-sm text-[#D9FF5B]">//</span>
          </div>
          <span className="font-['Sora',sans-serif] font-bold text-[17px] tracking-tight text-[#111214]">
            BREXAL
          </span>
        </Link>

        <nav className="hidden md:flex items-center gap-8 text-[13.5px] font-medium text-slate-600">
          <Link href="#copilot" className="hover:text-[#111214] transition-colors">AI Copilot</Link>
          <Link href="#features" className="hover:text-[#111214] transition-colors">Features</Link>
          <Link href="#architecture" className="hover:text-[#111214] transition-colors">Architecture</Link>
          <Link href="#pricing" className="hover:text-[#111214] transition-colors">Pricing</Link>
        </nav>

        <div className="hidden sm:flex items-center gap-3">
          <Link
            href="/login"
            className="px-3.5 py-2 text-[13px] font-semibold text-slate-700 hover:text-[#111214] transition-colors"
          >
            Sign in
          </Link>
          <Link
            href="/register"
            className="inline-flex items-center gap-1.5 px-4 py-2 rounded-full bg-[#4F46E5] hover:bg-[#4338CA] text-white text-[13px] font-semibold transition-all shadow-[0_6px_18px_rgba(79,70,229,0.28)]"
          >
            <span>Start free</span>
            <ArrowRight size={14} />
          </Link>
        </div>

        <button
          type="button"
          onClick={() => setMobileOpen((v) => !v)}
          className="md:hidden p-2 rounded-lg text-[#111214] hover:bg-slate-100"
          aria-label="Toggle navigation"
        >
          {mobileOpen ? <X size={20} /> : <Menu size={20} />}
        </button>
      </div>

      {mobileOpen && (
        <div className="md:hidden bg-white border-t border-slate-100 px-4 py-4 space-y-2">
          <Link href="#copilot" onClick={() => setMobileOpen(false)} className="block px-3 py-2 rounded-lg text-sm font-medium text-slate-700 hover:bg-slate-50">AI Copilot</Link>
          <Link href="#features" onClick={() => setMobileOpen(false)} className="block px-3 py-2 rounded-lg text-sm font-medium text-slate-700 hover:bg-slate-50">Features</Link>
          <Link href="#architecture" onClick={() => setMobileOpen(false)} className="block px-3 py-2 rounded-lg text-sm font-medium text-slate-700 hover:bg-slate-50">Architecture</Link>
          <Link href="#pricing" onClick={() => setMobileOpen(false)} className="block px-3 py-2 rounded-lg text-sm font-medium text-slate-700 hover:bg-slate-50">Pricing</Link>
          <div className="pt-2 grid grid-cols-2 gap-2">
            <Link href="/login" className="text-center py-2.5 rounded-full border border-slate-200 text-xs font-bold">Sign in</Link>
            <Link href="/register" className="text-center py-2.5 rounded-full bg-[#4F46E5] text-white text-xs font-bold">Start free</Link>
          </div>
        </div>
      )}
    </header>
  );
}

/* ═══════════════════════════════════════════════════════════════
   2. HERO SECTION (STRIPE DIAGONAL MESH + META FLOATING CARDS)
   ═══════════════════════════════════════════════════════════════ */
function HeroSection() {
  return (
    <section className="relative overflow-hidden bg-white pt-12 pb-16 sm:pt-20 sm:pb-24 px-4 sm:px-8">
      {/* Diagonal Stripe-style Vibrant Mesh Gradient on Right */}
      <div
        className="pointer-events-none select-none absolute -top-32 -right-24 w-[760px] h-[680px] opacity-85 blur-[2px] -rotate-12 rounded-[120px]"
        style={{
          background:
            "linear-gradient(135deg, rgba(79,70,229,0.22) 0%, rgba(168,85,247,0.45) 38%, rgba(236,72,153,0.55) 68%, rgba(249,115,22,0.7) 100%)",
          maskImage: "linear-gradient(to left, black 45%, transparent 100%)",
          WebkitMaskImage: "linear-gradient(to left, black 45%, transparent 100%)",
        }}
      />

      <div className="relative z-10 max-w-[1200px] mx-auto grid grid-cols-1 lg:grid-cols-12 gap-12 items-center">
        {/* Left: Copy + CTAs */}
        <div className="lg:col-span-6 text-left">
          <div className="inline-flex items-center gap-2 px-3 py-1 rounded-full bg-slate-100 border border-slate-200/80 text-[11px] font-mono font-semibold text-slate-700 mb-6">
            <span className="w-2 h-2 rounded-full bg-[#4F46E5] animate-pulse" />
            <span>Global reliability running on BREXAL · 99.98% SLA</span>
          </div>

          <h1 className="font-['Sora',sans-serif] text-[36px] sm:text-[54px] lg:text-[60px] font-bold tracking-[-0.035em] leading-[1.06] text-[#111214] mb-5">
            Monitor, debug &amp;{" "}
            <span className="bg-gradient-to-r from-[#4F46E5] via-[#D946EF] to-[#F97316] bg-clip-text text-transparent">
              heal your apps
            </span>{" "}
            in real time.
          </h1>

          <p className="text-[15px] sm:text-[17.5px] text-slate-600 leading-relaxed max-w-[540px] mb-8">
            BREXAL unifies live server telemetry, 5-minute uptime checks, sprint bug tracking, and Gemini AI root-cause analysis in one modern workspace.
          </p>

          <div className="flex flex-col sm:flex-row items-stretch sm:items-center gap-3.5 max-w-[340px] sm:max-w-none">
            <Link
              href="/register"
              className="px-6 py-3.5 rounded-full bg-[#4F46E5] hover:bg-[#4338CA] text-white text-sm font-semibold transition-all shadow-[0_10px_28px_rgba(79,70,229,0.3)] flex items-center justify-center gap-2"
            >
              <span>Start free trial</span>
              <ArrowRight size={16} />
            </Link>
            <Link
              href="/dashboard"
              className="px-6 py-3.5 rounded-full bg-white hover:bg-slate-50 border border-slate-200 text-[#111214] text-sm font-semibold transition-all flex items-center justify-center gap-2 shadow-2xs"
            >
              <span>Open live console</span>
              <ArrowUpRight size={16} />
            </Link>
          </div>
        </div>

        {/* Right: Meta One-style Floating Tilted Product Cards */}
        <div className="lg:col-span-6 relative flex items-center justify-center min-h-[340px] sm:min-h-[400px]">
          {/* Back Tilted Card: Server Telemetry */}
          <div className="w-[230px] sm:w-[260px] rounded-[24px] bg-white/95 backdrop-blur-md border border-slate-200/80 p-5 shadow-[0_24px_60px_rgba(17,18,20,0.12)] -rotate-6 -translate-x-10 sm:-translate-x-14 -translate-y-4">
            <div className="flex items-center justify-between mb-3">
              <span className="text-[11px] font-bold uppercase tracking-wider text-slate-400">Uptime SLA</span>
              <span className="px-2 py-0.5 rounded-full bg-emerald-50 text-emerald-700 text-[10px] font-bold">Operational</span>
            </div>
            <div className="font-['Sora',sans-serif] text-3xl font-bold text-[#111214] mb-3">99.98%</div>
            <div className="space-y-2 text-xs text-slate-600">
              <div className="flex justify-between"><span>Response (p95)</span><span className="font-mono font-bold text-[#111214]">18ms</span></div>
              <div className="flex justify-between"><span>CPU Load</span><span className="font-mono font-bold text-[#111214]">24%</span></div>
              <div className="flex justify-between"><span>RAM Usage</span><span className="font-mono font-bold text-[#111214]">42%</span></div>
            </div>
          </div>

          {/* Front Tilted Card: AI Copilot + Floating Violet Icon */}
          <div className="relative w-[240px] sm:w-[270px] rounded-[24px] bg-[#111214] text-white p-5 shadow-[0_28px_70px_rgba(79,70,229,0.28)] rotate-3 translate-x-6 sm:translate-x-10 translate-y-10 border border-white/10">
            <div className="absolute -top-5 -right-4 w-12 h-12 rounded-2xl bg-white shadow-lg flex items-center justify-center border border-slate-100">
              <Sparkles size={22} className="text-[#4F46E5]" />
            </div>
            <div className="inline-flex items-center gap-1.5 px-2.5 py-0.5 rounded-full bg-[#D9FF5B]/15 text-[#D9FF5B] text-[10px] font-bold uppercase tracking-wider mb-3">
              <span>AI Root Cause</span>
            </div>
            <div className="font-['Sora',sans-serif] text-lg font-semibold leading-snug mb-3">
              Incident #412 diagnosed in 42 seconds
            </div>
            <div className="rounded-xl bg-white/10 p-3 text-[11px] font-mono text-white/80">
              PoolExhausted → Suggested pool_size=20 fix ready
            </div>
            <div className="mt-4 flex items-center justify-between text-[11px] text-white/60">
              <span>Health Score</span>
              <span className="font-mono font-bold text-[#D9FF5B]">98 / 100</span>
            </div>
          </div>
        </div>
      </div>

      {/* Partner / Stack Strip */}
      <div className="relative z-10 max-w-[1100px] mx-auto mt-14 pt-8 border-t border-slate-100 flex flex-wrap items-center justify-center gap-8 sm:gap-12 text-slate-400">
        {[
          { name: "FastAPI", icon: Zap },
          { name: "Next.js 16", icon: Layers },
          { name: "OpenTelemetry", icon: Activity },
          { name: "PostgreSQL", icon: Server },
          { name: "GitHub", icon: GitBranch },
          { name: "Gemini AI", icon: Cpu },
        ].map(({ name, icon: Icon }) => (
          <div key={name} className="flex items-center gap-2 text-sm font-semibold tracking-tight">
            <Icon size={16} />
            <span>{name}</span>
          </div>
        ))}
      </div>
    </section>
  );
}

/* ═══════════════════════════════════════════════════════════════
   3. AI COPILOT COMPANION SECTION (TACTILE 3D DOTS STYLE)
   ═══════════════════════════════════════════════════════════════ */
function AiCompanionSection() {
  return (
    <section id="copilot" className="py-16 sm:py-24 px-4 sm:px-8 bg-[#FAFBFD] border-t border-slate-100">
      <div className="max-w-[1040px] mx-auto text-center">
        <div className="inline-flex items-center gap-2 px-3 py-1 rounded-full bg-violet-100 text-[#4F46E5] text-[11px] font-bold uppercase tracking-wider mb-4">
          <Sparkles size={12} />
          <span>Proactive AI Copilot</span>
        </div>

        <h2 className="font-['Sora',sans-serif] text-[28px] sm:text-[42px] font-bold tracking-tight text-[#111214] mb-3">
          Meet your AI Copilot that handles incidents before downtime
        </h2>
        <p className="text-[14.5px] sm:text-[16px] text-slate-500 max-w-[600px] mx-auto mb-10">
          Combines 7-day Pandas/NumPy failure prediction with Gemini Flash root-cause analysis in plain English.
        </p>

        {/* 3D Mascot Stage with Floating Alert Pills */}
        <div className="relative max-w-[680px] mx-auto rounded-[28px] bg-white border border-slate-200/80 p-6 sm:p-10 shadow-[0_24px_60px_rgba(17,18,20,0.06)]">
          <div className="hidden sm:block absolute top-6 left-6 px-3.5 py-2 rounded-2xl bg-white border border-slate-200 shadow-md text-left text-xs">
            <div className="font-bold text-[#111214]">7-Day Prediction Alert</div>
            <div className="text-slate-500">RAM slope +12% · 84% confidence</div>
          </div>

          <div className="hidden sm:block absolute top-6 right-6 px-3.5 py-2 rounded-2xl bg-[#111214] text-white shadow-md text-left text-xs">
            <div className="font-bold text-[#D9FF5B]">Auto-Fix Ready</div>
            <div className="text-white/75">Root cause found in &lt; 90s</div>
          </div>

          <img
            src="/brexal-ai-companions.jpg"
            alt="BREXAL AI Copilot Companions"
            className="w-full max-w-[440px] mx-auto rounded-2xl object-contain"
          />

          <div className="mt-6 grid grid-cols-2 sm:grid-cols-4 gap-2.5 text-left">
            {[
              { title: "60s Setup", sub: "Zero code changes" },
              { title: "< 90s RCA", sub: "Gemini AI Copilot" },
              { title: "5m Uptime", sub: "Automated checks" },
              { title: "0–100 Score", sub: "Live Health Index" },
            ].map((item) => (
              <div key={item.title} className="rounded-xl bg-[#F8FAFC] border border-slate-200/70 px-3.5 py-2.5">
                <div className="font-['Sora',sans-serif] text-sm font-bold text-[#111214]">{item.title}</div>
                <div className="text-[11px] text-slate-500">{item.sub}</div>
              </div>
            ))}
          </div>
        </div>
      </div>
    </section>
  );
}

/* ═══════════════════════════════════════════════════════════════
   4. UNIFIED PLATFORM FEATURES (WITH + / - COLLAPSIBLE TOGGLE)
   ═══════════════════════════════════════════════════════════════ */
function PlatformModulesSection() {
  const [showSection, setShowSection] = useState(false);
  const [openTitles, setOpenTitles] = useState<string[]>([]);

  const modules = [
    {
      title: "AI Incident Copilot",
      desc: "Correlates stack traces, recent commits, and server spikes to pinpoint root causes in under 90 seconds.",
      icon: Sparkles,
      badge: "AI Core",
      metric: "< 90s Root-Cause",
      highlights: [
        "Automatic stack-trace & log correlation",
        "AI-suggested code & config fixes",
        "Severity scoring & instant team alerts",
      ],
    },
    {
      title: "Uptime & SLA Monitor",
      desc: "Continuous multi-region HTTP, API, and latency checks with instant incident alerting and public status pages.",
      icon: Activity,
      badge: "99.98% SLA",
      metric: "5-Min Check Intervals",
      highlights: [
        "HTTP, HTTPS & API endpoint health checks",
        "Response-time & p95 latency tracking",
        "Shareable public status pages (/status)",
      ],
    },
    {
      title: "Bug Tracking & Kanban",
      desc: "Capture runtime exceptions automatically and move issues seamlessly through sprint Kanban boards.",
      icon: Bug,
      badge: "Triage",
      metric: "Zero-Friction Triage",
      highlights: [
        "Auto-grouped runtime errors & deduping",
        "Drag-and-drop Sprint Kanban board",
        "Role-based priority & SLA tracking",
      ],
    },
    {
      title: "Live Logs & Telemetry",
      desc: "Stream, filter, and search structured application logs alongside CPU, memory, and disk metrics.",
      icon: Terminal,
      badge: "Real-Time",
      metric: "OTLP + Agent Ingest",
      highlights: [
        "Live log tailing with instant keyword filters",
        "Correlated CPU, RAM & disk telemetry",
        "API ingestion keys for any backend",
      ],
    },
    {
      title: "Infrastructure Mesh",
      desc: "Monitor FastAPI services, Next.js frontends, databases, and background workers from one topology view.",
      icon: Server,
      badge: "Infra",
      metric: "Full-Stack Visibility",
      highlights: [
        "Service-level CPU, memory & uptime cards",
        "Database & background worker health",
        "Environment & deployment diagnostics",
      ],
    },
    {
      title: "Maintenance & Roadmap",
      desc: "Schedule maintenance windows, track release milestones, and collaborate across engineering teams.",
      icon: Map,
      badge: "Planning",
      metric: "Team-Wide Sync",
      highlights: [
        "Planned maintenance windows & notifications",
        "Interactive product & release roadmap",
        "5-role RBAC & shared team inbox",
      ],
    },
  ];

  const toggleTitle = (title: string) => {
    setOpenTitles((prev) =>
      prev.includes(title) ? prev.filter((t) => t !== title) : [...prev, title]
    );
  };

  return (
    <section id="features" className="py-14 sm:py-20 px-4 sm:px-8 bg-white border-t border-slate-100">
      <div className="max-w-[1160px] mx-auto">
        <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-5">
          <div>
            <div className="inline-flex items-center gap-2 text-[11px] font-bold tracking-[0.18em] uppercase text-[#4F46E5] mb-2.5">
              <span className="w-1.5 h-1.5 rounded-full bg-[#4F46E5]" />
              <span>Unified Platform</span>
            </div>
            <h2 className="font-['Sora',sans-serif] text-[25px] sm:text-[36px] font-semibold tracking-tight text-[#111214]">
              Everything your engineering team needs
            </h2>
          </div>

          <button
            type="button"
            aria-expanded={showSection}
            aria-label={showSection ? "Hide features" : "Show features"}
            onClick={() => setShowSection((v) => !v)}
            className={`w-11 h-11 rounded-full flex items-center justify-center border transition-all cursor-pointer shadow-xs shrink-0 ${
              showSection
                ? "bg-[#111214] text-[#D9FF5B] border-[#111214]"
                : "bg-[#4F46E5] text-white border-[#4F46E5] hover:bg-[#4338CA]"
            }`}
          >
            {showSection ? <Minus size={20} /> : <Plus size={20} />}
          </button>
        </div>

        {showSection && (
          <div className="mt-10">
            {/* Mobile: Clean non-card interactive list */}
            <div className="md:hidden divide-y divide-slate-200/80 border-y border-slate-200/80">
              {modules.map(({ title, desc, icon: Icon, badge, metric, highlights }) => {
                const isOpen = openTitles.includes(title);
                return (
                  <div key={title} className="py-3.5">
                    <button
                      type="button"
                      aria-expanded={isOpen}
                      onClick={() => toggleTitle(title)}
                      className="w-full flex items-center justify-between gap-3 text-left cursor-pointer"
                    >
                      <div className="flex items-center gap-3 min-w-0">
                        <div className={`w-9 h-9 rounded-xl flex items-center justify-center shrink-0 ${isOpen ? "bg-[#4F46E5] text-white" : "bg-violet-50 text-[#4F46E5]"}`}>
                          <Icon size={18} />
                        </div>
                        <div className="min-w-0">
                          <div className="font-['Sora',sans-serif] text-[15.5px] font-semibold text-[#111214] truncate">{title}</div>
                          <div className="text-[11px] font-medium text-slate-500">{badge}</div>
                        </div>
                      </div>
                      <span className={`w-8 h-8 rounded-full flex items-center justify-center shrink-0 ${isOpen ? "bg-[#111214] text-white" : "bg-slate-100 text-[#111214]"}`}>
                        {isOpen ? <Minus size={16} /> : <Plus size={16} />}
                      </span>
                    </button>

                    {isOpen && (
                      <div className="mt-3 pl-12 pr-1 space-y-3">
                        <p className="text-[13px] text-slate-600 leading-relaxed">{desc}</p>
                        <div className="inline-flex items-center gap-1.5 px-2.5 py-1 rounded-full bg-violet-50 text-[#4F46E5] text-[11px] font-bold">
                          <Zap size={12} />
                          <span>{metric}</span>
                        </div>
                        <ul className="space-y-1.5">
                          {highlights.map((item) => (
                            <li key={item} className="flex items-start gap-2 text-[12.5px] text-slate-600">
                              <span className="w-4 h-4 rounded-full bg-emerald-100 text-emerald-700 flex items-center justify-center shrink-0 mt-0.5">
                                <Check size={10} />
                              </span>
                              <span>{item}</span>
                            </li>
                          ))}
                        </ul>
                      </div>
                    )}
                  </div>
                );
              })}
            </div>

            {/* Laptop / Desktop: Interactive 3-Column Grid */}
            <div className="hidden md:grid md:grid-cols-2 lg:grid-cols-3 gap-5 items-start">
              {modules.map(({ title, desc, icon: Icon, badge, metric, highlights }) => {
                const isOpen = openTitles.includes(title);
                return (
                  <div
                    key={title}
                    role="button"
                    tabIndex={0}
                    aria-expanded={isOpen}
                    onClick={() => toggleTitle(title)}
                    onKeyDown={(e) => {
                      if (e.key === "Enter" || e.key === " ") {
                        e.preventDefault();
                        toggleTitle(title);
                      }
                    }}
                    className={`group rounded-[22px] bg-[#FAFBFD] p-6 border transition-all flex flex-col justify-between cursor-pointer text-left select-none ${
                      isOpen
                        ? "border-[#4F46E5] ring-2 ring-[#4F46E5]/15 bg-white shadow-[0_20px_48px_rgba(79,70,229,0.12)]"
                        : "border-slate-200/80 hover:border-[#4F46E5]/40 hover:bg-white"
                    }`}
                  >
                    <div>
                      <div className="flex items-center justify-between mb-5">
                        <div className={`w-11 h-11 rounded-2xl flex items-center justify-center transition-colors ${isOpen ? "bg-[#4F46E5] text-white" : "bg-violet-50 text-[#4F46E5]"}`}>
                          <Icon size={20} />
                        </div>
                        <span className="px-2.5 py-1 rounded-full bg-white border border-slate-200 text-[10.5px] font-semibold text-slate-600">
                          {badge}
                        </span>
                      </div>
                      <h3 className="font-['Sora',sans-serif] text-[18px] font-semibold text-[#111214] mb-2">{title}</h3>
                      <p className="text-[13.5px] text-slate-500 leading-relaxed">{desc}</p>
                    </div>

                    {isOpen && (
                      <div className="mt-5 pt-4 border-t border-slate-100 space-y-3" onClick={(e) => e.stopPropagation()}>
                        <div className="inline-flex items-center gap-1.5 px-2.5 py-1 rounded-full bg-violet-50 text-[#4F46E5] text-[11px] font-bold">
                          <Zap size={12} />
                          <span>{metric}</span>
                        </div>
                        <ul className="space-y-2">
                          {highlights.map((item) => (
                            <li key={item} className="flex items-start gap-2 text-[12.5px] text-slate-600">
                              <span className="w-4 h-4 rounded-full bg-emerald-100 text-emerald-700 flex items-center justify-center shrink-0 mt-0.5">
                                <Check size={10} />
                              </span>
                              <span>{item}</span>
                            </li>
                          ))}
                        </ul>
                        <div className="pt-2 flex justify-end">
                          <button
                            type="button"
                            onClick={() => toggleTitle(title)}
                            className="w-9 h-9 rounded-full border border-slate-200 hover:bg-slate-50 text-[#111214] flex items-center justify-center cursor-pointer"
                            aria-label="Collapse details"
                          >
                            <Minus size={15} />
                          </button>
                        </div>
                      </div>
                    )}

                    {!isOpen && (
                      <div className="mt-6 pt-4 border-t border-slate-100 flex items-center justify-between text-[12px] font-semibold text-[#4F46E5]">
                        <span>View details</span>
                        <span className="w-6 h-6 rounded-full bg-violet-50 text-[#4F46E5] flex items-center justify-center">
                          <Plus size={14} />
                        </span>
                      </div>
                    )}
                  </div>
                );
              })}
            </div>
          </div>
        )}
      </div>
    </section>
  );
}

/* ═══════════════════════════════════════════════════════════════
   5. SYSTEM ARCHITECTURE FLOW (ROYAL BLUE + CREAM TICKET STYLE)
   ═══════════════════════════════════════════════════════════════ */
function SystemArchitectureSection() {
  return (
    <section id="architecture" className="py-16 sm:py-20 px-4 sm:px-8 bg-[#1E3A8A] text-white">
      <div className="max-w-[1160px] mx-auto">
        <div className="text-center max-w-[680px] mx-auto mb-10 sm:mb-12">
          <div className="inline-flex items-center gap-2 px-3 py-1 rounded-full bg-[#FACC15] text-[#111214] text-[10.5px] font-bold uppercase tracking-wider mb-3">
            <span>System Architecture</span>
          </div>
          <h2 className="font-['Sora',sans-serif] text-[26px] sm:text-[38px] font-bold tracking-tight">
            How BREXAL works end-to-end
          </h2>
          <p className="text-sm sm:text-base text-blue-100 mt-2">
            From your users and Python server agent to FastAPI, SQLAlchemy, and Gemini AI.
          </p>
        </div>

        <div className="grid grid-cols-1 lg:grid-cols-12 gap-4 items-center">
          <div className="lg:col-span-3 space-y-3">
            <div className="rounded-2xl bg-[#FEF9C3] text-[#111214] p-4">
              <div className="text-[10px] font-bold uppercase tracking-wider text-blue-800 mb-1">1. User / Team</div>
              <div className="font-['Sora',sans-serif] text-sm font-bold">Next.js Console (:3000)</div>
              <p className="text-xs text-slate-700 mt-1">Role-based dashboards for Admin, PM, Dev, Tester &amp; Viewer.</p>
            </div>
            <div className="rounded-2xl bg-white text-[#111214] p-4">
              <div className="text-[10px] font-bold uppercase tracking-wider text-blue-800 mb-1">2. Target Server</div>
              <div className="font-['Sora',sans-serif] text-sm font-bold">nexvora_agent.py + OTLP</div>
              <p className="text-xs text-slate-600 mt-1">Sends CPU, RAM, Disk (60s) &amp; logs via X-Nexvora-Key.</p>
            </div>
          </div>

          <div className="lg:col-span-1 flex justify-center">
            <span className="w-9 h-9 rounded-full bg-[#FACC15] text-[#111214] flex items-center justify-center font-bold rotate-90 lg:rotate-0">→</span>
          </div>

          <div className="lg:col-span-4 rounded-[24px] bg-[#111214] p-5 border border-white/15 space-y-3">
            <div className="inline-block px-2.5 py-0.5 rounded-full bg-[#D9FF5B] text-[#111214] text-[10px] font-bold uppercase">
              3. FastAPI Backend (:5000)
            </div>
            <div className="rounded-xl bg-white/10 p-3">
              <div className="text-xs font-semibold">RBAC &amp; 20+ REST Routers</div>
              <div className="text-[11px] text-white/65">JWT cookies, role checks &amp; ingestion endpoints</div>
            </div>
            <div className="rounded-xl bg-white/10 p-3">
              <div className="text-xs font-semibold">APScheduler Jobs</div>
              <div className="text-[11px] text-white/65">5-min uptime checks + Monday weekly CTO report</div>
            </div>
            <div className="rounded-xl bg-[#4F46E5] p-3">
              <div className="text-xs font-semibold">Revenue &amp; SLA Engine</div>
              <div className="text-[11px] text-indigo-100">30-day error budget burn rate &amp; hourly risk</div>
            </div>
          </div>

          <div className="lg:col-span-1 flex justify-center">
            <span className="w-9 h-9 rounded-full bg-[#FACC15] text-[#111214] flex items-center justify-center font-bold rotate-90 lg:rotate-0">→</span>
          </div>

          <div className="lg:col-span-3 space-y-3">
            <div className="rounded-2xl bg-white text-[#111214] p-4">
              <div className="text-[10px] font-bold uppercase tracking-wider text-blue-800 mb-1">4. SQLAlchemy DB</div>
              <div className="font-['Sora',sans-serif] text-sm font-bold">SQLite / PostgreSQL</div>
              <p className="text-xs text-slate-600 mt-1">Stores Apps, Uptime, Metrics, Bugs &amp; OTLP spans.</p>
            </div>
            <div className="rounded-2xl bg-[#FEF9C3] text-[#111214] p-4">
              <div className="text-[10px] font-bold uppercase tracking-wider text-blue-800 mb-1">5. AI &amp; MLOps</div>
              <div className="font-['Sora',sans-serif] text-sm font-bold">Gemini AI + Pandas/NumPy</div>
              <p className="text-xs text-slate-700 mt-1">0–100 Health Score, 7-day prediction &amp; &lt; 90s fixes.</p>
            </div>
          </div>
        </div>
      </div>
    </section>
  );
}

/* ═══════════════════════════════════════════════════════════════
   6. DARK PRICING & TRIAL SECTION (ML.AI DARK CARD STYLE)
   ═══════════════════════════════════════════════════════════════ */
function DarkPricingSection() {
  const plans = [
    {
      name: "Starter",
      badge: "Free forever",
      price: "Free",
      period: "for 3 apps",
      features: ["1-minute uptime checks", "Bug tracker & Kanban", "7-day log retention", "Role-based access"],
      cta: "Start free →",
      href: "/register",
      featured: false,
    },
    {
      name: "Pro",
      badge: "Most Popular",
      price: "$29",
      period: "/ month",
      features: ["Unlimited monitored apps", "Gemini AI Copilot (< 90s)", "7-day failure prediction", "Revenue & SLA burn rate"],
      cta: "Start 7-day free trial →",
      href: "/register",
      featured: true,
    },
    {
      name: "Enterprise",
      badge: "Custom SLA",
      price: "Custom",
      period: "dedicated cluster",
      features: ["99.99% uptime SLA", "Custom data retention", "PostgreSQL + SSO", "24/7 priority support"],
      cta: "Open console →",
      href: "/dashboard",
      featured: false,
    },
  ];

  return (
    <section id="pricing" className="py-16 sm:py-24 px-4 sm:px-8 bg-[#111214] text-white">
      <div className="max-w-[1160px] mx-auto">
        <div className="text-center max-w-[620px] mx-auto mb-12">
          <div className="inline-flex items-center gap-2 px-3 py-1 rounded-full bg-white/10 text-white/80 text-xs font-medium mb-4">
            <span>Hey developers</span>
          </div>
          <h2 className="font-['Sora',sans-serif] text-[30px] sm:text-[42px] font-semibold tracking-tight mb-3">
            Start monitoring in 60s.{" "}
            <span className="text-white/50">First 7 days free.</span>
          </h2>
          <p className="text-sm sm:text-base text-white/60">
            No complex setup, no meter anxiety. Pick the plan that fits your engineering team.
          </p>
        </div>

        <div className="grid grid-cols-1 md:grid-cols-3 gap-6">
          {plans.map((p) => (
            <div
              key={p.name}
              className={`rounded-[24px] p-7 flex flex-col justify-between border ${
                p.featured
                  ? "bg-[#1A1C21] border-[#4F46E5] shadow-[0_24px_60px_rgba(79,70,229,0.22)]"
                  : "bg-[#17181C] border-white/10"
              }`}
            >
              <div>
                <div className="flex items-center justify-between mb-4">
                  <span className="text-sm font-semibold text-white">{p.name}</span>
                  <span className={`px-2.5 py-0.5 rounded-full text-[10.5px] font-semibold ${p.featured ? "bg-[#4F46E5] text-white" : "bg-white/10 text-white/75"}`}>
                    {p.badge}
                  </span>
                </div>
                <div className="flex items-baseline gap-2 mb-6">
                  <span className="font-['Sora',sans-serif] text-4xl font-bold">{p.price}</span>
                  <span className="text-xs text-white/55">{p.period}</span>
                </div>
                <ul className="space-y-3 mb-8">
                  {p.features.map((f) => (
                    <li key={f} className="flex items-center gap-2.5 text-[13px] text-white/85">
                      <span className="w-4 h-4 rounded-full bg-emerald-500/20 text-emerald-400 flex items-center justify-center shrink-0">
                        <Check size={11} />
                      </span>
                      <span>{f}</span>
                    </li>
                  ))}
                </ul>
              </div>

              <Link
                href={p.href}
                className={`w-full py-3 rounded-full text-center text-xs font-bold transition-all ${
                  p.featured
                    ? "bg-white text-[#111214] hover:bg-slate-100"
                    : "bg-white/10 text-white hover:bg-white/20"
                }`}
              >
                {p.cta}
              </Link>
            </div>
          ))}
        </div>
      </div>
    </section>
  );
}

/* ═══════════════════════════════════════════════════════════════
   7. DEEP VIOLET CTA FOOTER (HOSTINGER + STRIPE STYLE)
   ═══════════════════════════════════════════════════════════════ */
function FooterSection() {
  return (
    <footer className="bg-[#111214] text-white px-4 sm:px-8 pb-12 pt-4">
      <div className="max-w-[1160px] mx-auto">
        <div
          className="rounded-[26px] p-8 sm:p-10 flex flex-col sm:flex-row items-start sm:items-center justify-between gap-6 mb-10"
          style={{
            background: "linear-gradient(135deg, #312E81 0%, #4F46E5 55%, #7C3AED 100%)",
          }}
        >
          <div>
            <div className="font-['Sora',sans-serif] text-2xl sm:text-3xl font-bold mb-1">
              Monitor. Predict. Heal.
            </div>
            <p className="text-sm text-indigo-100">
              Start tracking uptime, server health, and AI root causes in 60 seconds.
            </p>
          </div>
          <Link
            href="/register"
            className="px-6 py-3 rounded-full bg-white text-[#111214] hover:bg-slate-100 text-xs font-bold uppercase tracking-wider shrink-0"
          >
            Get Started Today →
          </Link>
        </div>

        <div className="flex flex-col sm:flex-row items-center justify-between gap-4 text-xs text-white/50 border-t border-white/10 pt-6">
          <div className="flex items-center gap-2">
            <span className="font-mono font-bold text-[#D9FF5B]">//</span>
            <span className="font-['Sora',sans-serif] font-bold text-white">BREXAL</span>
            <span>· Intelligent App Monitoring &amp; Self-Healing</span>
          </div>
          <div className="flex items-center gap-5">
            <Link href="/dashboard" className="hover:text-white">Dashboard</Link>
            <Link href="/login" className="hover:text-white">Sign in</Link>
            <Link href="/register" className="hover:text-white">Register</Link>
          </div>
          <div>&copy; {new Date().getFullYear()} BREXAL. All rights reserved.</div>
        </div>
      </div>
    </footer>
  );
}

/* ═══════════════════════════════════════════════════════════════
   8. MAIN LANDING PAGE EXPORT
   ═══════════════════════════════════════════════════════════════ */
export default function LandingPage() {
  return (
    <div className="min-h-screen bg-white text-[#111214] antialiased overflow-x-hidden">
      <Navbar />
      <main>
        <HeroSection />
        <AiCompanionSection />
        <PlatformModulesSection />
        <SystemArchitectureSection />
        <DarkPricingSection />
      </main>
      <FooterSection />
    </div>
  );
}
