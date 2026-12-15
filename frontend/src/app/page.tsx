"use client";

import React, { useState } from "react";
import Link from "next/link";
import {
  Activity,
  ArrowRight,
  Bug,
  Check,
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
   1. NAVBAR (SIMPLE & CLEAN WHITE)
   ═══════════════════════════════════════════════════════════════ */
function Navbar() {
  const [mobileOpen, setMobileOpen] = useState(false);

  return (
    <header className="sticky top-0 z-40 bg-white/90 backdrop-blur-md border-b border-slate-100">
      <div className="max-w-[1120px] mx-auto px-4 sm:px-8 h-16 flex items-center justify-between">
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
          <Link href="#pricing" className="hover:text-[#111214] transition-colors">Pricing</Link>
        </nav>

        <div className="hidden sm:flex items-center gap-3">
          <Link
            href="/login"
            className="px-3.5 py-2 text-[13px] font-semibold text-slate-600 hover:text-[#111214] transition-colors"
          >
            Sign in
          </Link>
          <Link
            href="/register"
            className="inline-flex items-center gap-1.5 px-4 py-2 rounded-full bg-[#111214] hover:bg-slate-800 text-white text-[13px] font-semibold transition-all"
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
          <Link href="#pricing" onClick={() => setMobileOpen(false)} className="block px-3 py-2 rounded-lg text-sm font-medium text-slate-700 hover:bg-slate-50">Pricing</Link>
          <div className="pt-2 grid grid-cols-2 gap-2">
            <Link href="/login" className="text-center py-2.5 rounded-full border border-slate-200 text-xs font-bold">Sign in</Link>
            <Link href="/register" className="text-center py-2.5 rounded-full bg-[#111214] text-white text-xs font-bold">Start free</Link>
          </div>
        </div>
      )}
    </header>
  );
}

/* ═══════════════════════════════════════════════════════════════
   2. HERO SECTION (PURE WHITE + SEAMLESS 3D COMPANIONS)
   ═══════════════════════════════════════════════════════════════ */
function HeroSection() {
  return (
    <section id="copilot" className="bg-white pt-14 pb-16 sm:pt-20 sm:pb-24 px-4 sm:px-8">
      <div className="max-w-[900px] mx-auto text-center">
        <div className="inline-flex items-center gap-2 px-3 py-1 rounded-full bg-slate-100 text-[11px] font-semibold text-slate-600 mb-6">
          <span className="w-1.5 h-1.5 rounded-full bg-emerald-500" />
          <span>BREXAL · Intelligent App Monitoring</span>
        </div>

        <h1 className="font-['Sora',sans-serif] text-[36px] sm:text-[54px] lg:text-[62px] font-bold tracking-[-0.035em] leading-[1.08] text-[#111214] mb-5">
          Monitor, debug &amp; heal <br className="hidden sm:inline" />
          your apps in real time.
        </h1>

        <p className="text-[15px] sm:text-[17.5px] text-slate-500 leading-relaxed max-w-[580px] mx-auto mb-8">
          BREXAL unifies live server telemetry, 5-minute uptime checks, bug tracking, and AI root-cause analysis in one clean workspace.
        </p>

        <div className="flex flex-col sm:flex-row items-stretch sm:items-center justify-center gap-3 max-w-[320px] sm:max-w-none mx-auto mb-10">
          <Link
            href="/register"
            className="px-6 py-3.5 rounded-full bg-[#111214] hover:bg-slate-800 text-white text-sm font-semibold transition-all flex items-center justify-center gap-2"
          >
            <span>Start free trial</span>
            <ArrowRight size={15} />
          </Link>
          <Link
            href="/dashboard"
            className="px-6 py-3.5 rounded-full bg-white hover:bg-slate-50 border border-slate-200 text-[#111214] text-sm font-semibold transition-all flex items-center justify-center"
          >
            Open live console
          </Link>
        </div>

        {/* Seamless 3D AI Companions Artwork (pure #FFFFFF blend) */}
        <div className="max-w-[520px] mx-auto mb-8">
          <img
            src="/brexal-ai-companions.jpg"
            alt="BREXAL AI Copilot Companions"
            className="w-full h-auto mx-auto object-contain mix-blend-multiply"
          />
        </div>

        {/* Clean Minimal 4-Stat Strip */}
        <div className="grid grid-cols-2 sm:grid-cols-4 gap-3 max-w-[780px] mx-auto text-left">
          {[
            { title: "60s Setup", sub: "Zero code changes" },
            { title: "< 90s RCA", sub: "Gemini AI Copilot" },
            { title: "99.98% SLA", sub: "5-min uptime checks" },
            { title: "0–100 Score", sub: "Live Health Index" },
          ].map((item) => (
            <div key={item.title} className="rounded-2xl bg-[#F8FAFC] border border-slate-200/70 px-4 py-3">
              <div className="font-['Sora',sans-serif] text-sm font-bold text-[#111214]">{item.title}</div>
              <div className="text-[11.5px] text-slate-500 mt-0.5">{item.sub}</div>
            </div>
          ))}
        </div>
      </div>
    </section>
  );
}

/* ═══════════════════════════════════════════════════════════════
   3. UNIFIED PLATFORM FEATURES (CLEAN + / - TOGGLE)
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
    <section id="features" className="py-14 sm:py-20 px-4 sm:px-8 bg-[#F8FAFC] border-t border-slate-100">
      <div className="max-w-[1120px] mx-auto">
        <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-5">
          <div>
            <div className="inline-flex items-center gap-2 text-[11px] font-bold tracking-[0.16em] uppercase text-slate-500 mb-2">
              <Layers size={12} />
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
            className={`w-11 h-11 rounded-full flex items-center justify-center border transition-all cursor-pointer shrink-0 ${
              showSection
                ? "bg-[#111214] text-white border-[#111214]"
                : "bg-white text-[#111214] border-slate-300 hover:border-[#111214]"
            }`}
          >
            {showSection ? <Minus size={20} /> : <Plus size={20} />}
          </button>
        </div>

        {showSection && (
          <div className="mt-10">
            {/* Mobile: Clean flat list */}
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
                        <Icon size={18} className="text-[#111214] shrink-0" />
                        <div className="min-w-0">
                          <div className="font-['Sora',sans-serif] text-[15.5px] font-semibold text-[#111214] truncate">{title}</div>
                          <div className="text-[11px] font-medium text-slate-500">{badge}</div>
                        </div>
                      </div>
                      <span className="w-8 h-8 rounded-full bg-white border border-slate-200 text-[#111214] flex items-center justify-center shrink-0">
                        {isOpen ? <Minus size={15} /> : <Plus size={15} />}
                      </span>
                    </button>

                    {isOpen && (
                      <div className="mt-3 pl-8 pr-1 space-y-3">
                        <p className="text-[13px] text-slate-600 leading-relaxed">{desc}</p>
                        <div className="inline-flex items-center gap-1.5 px-2.5 py-1 rounded-full bg-white border border-slate-200 text-[#111214] text-[11px] font-semibold">
                          <Zap size={12} />
                          <span>{metric}</span>
                        </div>
                        <ul className="space-y-1.5">
                          {highlights.map((item) => (
                            <li key={item} className="flex items-start gap-2 text-[12.5px] text-slate-600">
                              <Check size={13} className="text-emerald-600 shrink-0 mt-0.5" />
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

            {/* Desktop: Clean 3-Column Grid */}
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
                    className={`rounded-2xl bg-white p-6 border transition-all flex flex-col justify-between cursor-pointer text-left select-none ${
                      isOpen ? "border-[#111214] shadow-md" : "border-slate-200/80 hover:border-slate-300"
                    }`}
                  >
                    <div>
                      <div className="flex items-center justify-between mb-4">
                        <Icon size={20} className="text-[#111214]" />
                        <span className="px-2.5 py-0.5 rounded-full bg-slate-100 text-[10.5px] font-semibold text-slate-600">
                          {badge}
                        </span>
                      </div>
                      <h3 className="font-['Sora',sans-serif] text-[17.5px] font-semibold text-[#111214] mb-2">{title}</h3>
                      <p className="text-[13.5px] text-slate-500 leading-relaxed">{desc}</p>
                    </div>

                    {isOpen && (
                      <div className="mt-5 pt-4 border-t border-slate-100 space-y-3" onClick={(e) => e.stopPropagation()}>
                        <div className="inline-flex items-center gap-1.5 px-2.5 py-1 rounded-full bg-slate-100 text-[#111214] text-[11px] font-semibold">
                          <Zap size={12} />
                          <span>{metric}</span>
                        </div>
                        <ul className="space-y-2">
                          {highlights.map((item) => (
                            <li key={item} className="flex items-start gap-2 text-[12.5px] text-slate-600">
                              <Check size={13} className="text-emerald-600 shrink-0 mt-0.5" />
                              <span>{item}</span>
                            </li>
                          ))}
                        </ul>
                        <div className="pt-2 flex justify-end">
                          <button
                            type="button"
                            onClick={() => toggleTitle(title)}
                            className="w-8 h-8 rounded-full border border-slate-200 hover:bg-slate-50 text-[#111214] flex items-center justify-center cursor-pointer"
                            aria-label="Collapse details"
                          >
                            <Minus size={14} />
                          </button>
                        </div>
                      </div>
                    )}

                    {!isOpen && (
                      <div className="mt-5 pt-4 border-t border-slate-100 flex items-center justify-between text-[12px] font-semibold text-slate-600">
                        <span>View details</span>
                        <Plus size={14} />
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
   4. SIMPLE & CLEAN PRICING SECTION (ML.AI CHARCOAL CARD STYLE)
   ═══════════════════════════════════════════════════════════════ */
function PricingSection() {
  const plans = [
    {
      name: "Starter",
      tag: "Free forever",
      price: "Free",
      note: "for 3 apps",
      features: ["1-minute uptime checks", "Bug tracker & Kanban", "7-day log retention", "Role-based access"],
      cta: "Start free →",
      href: "/register",
      highlight: false,
    },
    {
      name: "Pro",
      tag: "7 days free",
      price: "$29",
      note: "/ month",
      features: ["Unlimited monitored apps", "Gemini AI Copilot (< 90s)", "7-day failure prediction", "Revenue & SLA burn rate"],
      cta: "Start free trial →",
      href: "/register",
      highlight: true,
    },
    {
      name: "Enterprise",
      tag: "Custom SLA",
      price: "Custom",
      note: "dedicated cluster",
      features: ["99.99% uptime SLA", "Custom data retention", "PostgreSQL + SSO", "24/7 priority support"],
      cta: "Open console →",
      href: "/dashboard",
      highlight: false,
    },
  ];

  return (
    <section id="pricing" className="py-16 sm:py-24 px-4 sm:px-8 bg-[#1F2023] text-white">
      <div className="max-w-[1060px] mx-auto">
        <div className="max-w-[600px] mb-12">
          <div className="inline-flex items-center px-3.5 py-1 rounded-full bg-white/10 text-white/80 text-xs font-medium mb-5">
            Hey developers
          </div>
          <h2 className="font-['Sora',sans-serif] text-[30px] sm:text-[42px] font-medium tracking-tight leading-[1.15] mb-3">
            Start in 60 seconds. <br />
            <span className="text-white/50">First 7 days free.</span>
          </h2>
          <p className="text-sm sm:text-base text-white/60">
            Simple, transparent pricing with no hidden telemetry limits.
          </p>
        </div>

        <div className="grid grid-cols-1 md:grid-cols-3 gap-5">
          {plans.map((p) => (
            <div
              key={p.name}
              className={`rounded-2xl p-6 flex flex-col justify-between border ${
                p.highlight ? "bg-[#151618] border-white/25" : "bg-[#18191C] border-white/10"
              }`}
            >
              <div>
                <div className="flex items-center gap-2.5 mb-5">
                  <span className="text-sm font-semibold text-white">{p.name}</span>
                  <span className="px-2.5 py-0.5 rounded-full bg-white/10 text-[10.5px] text-white/70">
                    {p.tag}
                  </span>
                </div>

                <div className="flex items-baseline gap-2 mb-6">
                  <span className="font-['Sora',sans-serif] text-4xl font-semibold text-white">{p.price}</span>
                  <span className="text-xs text-white/55">{p.note}</span>
                </div>

                <Link
                  href={p.href}
                  className={`block w-full py-2.5 rounded-full text-center text-xs font-semibold transition-all mb-6 ${
                    p.highlight
                      ? "bg-white text-[#111214] hover:bg-slate-200"
                      : "bg-white/10 text-white hover:bg-white/20"
                  }`}
                >
                  {p.cta}
                </Link>

                <ul className="space-y-3 border-t border-white/10 pt-5">
                  {p.features.map((f) => (
                    <li key={f} className="flex items-center gap-2.5 text-[12.5px] text-white/80">
                      <span className="w-4 h-4 rounded-full bg-emerald-500/20 text-emerald-400 flex items-center justify-center shrink-0">
                        <Check size={10} />
                      </span>
                      <span>{f}</span>
                    </li>
                  ))}
                </ul>
              </div>
            </div>
          ))}
        </div>
      </div>
    </section>
  );
}

/* ═══════════════════════════════════════════════════════════════
   5. CLEAN FOOTER
   ═══════════════════════════════════════════════════════════════ */
function FooterSection() {
  return (
    <footer className="bg-[#1F2023] text-white/60 px-4 sm:px-8 py-8 border-t border-white/10">
      <div className="max-w-[1060px] mx-auto flex flex-col sm:flex-row items-center justify-between gap-4 text-xs">
        <div className="flex items-center gap-2">
          <span className="font-mono font-bold text-[#D9FF5B]">//</span>
          <span className="font-['Sora',sans-serif] font-bold text-white">BREXAL</span>
          <span>· App Monitoring &amp; Self-Healing</span>
        </div>
        <div className="flex items-center gap-5">
          <Link href="/dashboard" className="hover:text-white">Dashboard</Link>
          <Link href="/login" className="hover:text-white">Sign in</Link>
          <Link href="/register" className="hover:text-white">Register</Link>
        </div>
        <div>&copy; {new Date().getFullYear()} BREXAL. All rights reserved.</div>
      </div>
    </footer>
  );
}

/* ═══════════════════════════════════════════════════════════════
   6. MAIN LANDING PAGE EXPORT
   ═══════════════════════════════════════════════════════════════ */
export default function LandingPage() {
  return (
    <div className="min-h-screen bg-white text-[#111214] antialiased overflow-x-hidden">
      <Navbar />
      <main>
        <HeroSection />
        <PlatformModulesSection />
        <PricingSection />
      </main>
      <FooterSection />
    </div>
  );
}
