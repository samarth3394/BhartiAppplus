"use client";

import React, { useEffect, useRef, useState } from "react";
import Link from "next/link";
import {
  ArrowUpRight,
  BarChart2,
  Bug,
  Check,
  ChevronDown,
  Cpu,
  GitBranch,
  Layers,
  Lightbulb,
  Menu,
  MessageSquare,
  Minus,
  Plus,
  Server,
  ShieldCheck,
  Sparkles,
  Star,
  Terminal,
  TrendingUp,
  Users,
  Workflow,
  X,
  Zap,
  Activity,
  Map,
  Kanban,
  Wrench,
} from "lucide-react";

/* ═══════════════════════════════════════════════════════════════
   HERO CARDS SHOWCASE (MOBILE AUTO-SCROLL + DESKTOP 3D ARC)
   ═══════════════════════════════════════════════════════════════ */
type HeroCardId = "uptime" | "telemetry" | "ai" | "chart" | "observability" | "connect" | "events";

const HERO_CARD_CONFIGS: { id: HeroCardId; desktopClass: string; desktopTransform: string }[] = [
  {
    id: "uptime",
    desktopClass: "hidden lg:flex w-[145px] h-[155px]",
    desktopTransform: "rotateY(22deg) translateY(-16px)",
  },
  {
    id: "telemetry",
    desktopClass: "hidden sm:flex w-[165px] h-[160px]",
    desktopTransform: "rotateY(14deg) translateY(-6px)",
  },
  {
    id: "ai",
    desktopClass: "flex w-[165px] sm:w-[175px] h-[168px]",
    desktopTransform: "rotateY(7deg) translateY(4px)",
  },
  {
    id: "chart",
    desktopClass: "flex w-[175px] sm:w-[190px] h-[174px]",
    desktopTransform: "rotateY(2deg) translateY(8px)",
  },
  {
    id: "observability",
    desktopClass: "flex w-[185px] sm:w-[200px] h-[176px]",
    desktopTransform: "translateY(8px)",
  },
  {
    id: "connect",
    desktopClass: "hidden sm:flex w-[170px] h-[168px]",
    desktopTransform: "rotateY(-7deg) translateY(4px)",
  },
  {
    id: "events",
    desktopClass: "hidden md:flex w-[165px] h-[160px]",
    desktopTransform: "rotateY(-14deg) translateY(-6px)",
  },
];

function HeroCardItem({
  id,
  className = "",
  style,
}: {
  id: HeroCardId;
  className?: string;
  style?: React.CSSProperties;
}) {
  switch (id) {
    case "uptime":
      return (
        <div
          className={`flex-col justify-between rounded-2xl bg-white/95 text-[#111214] p-3.5 shadow-[0_18px_40px_rgba(0,40,90,0.16)] shrink-0 ${className}`}
          style={style}
        >
          <div className="text-[10px] font-semibold text-slate-400 uppercase tracking-wider">Uptime SLA</div>
          <div>
            <div className="font-['Sora',sans-serif] text-2xl font-bold text-[#111214]">99.98%</div>
            <div className="mt-2 flex items-end gap-1 h-7">
              {[60, 75, 70, 90, 85, 100, 95].map((h, idx) => (
                <span key={idx} className="flex-1 rounded-sm bg-[#0D80D8]/80" style={{ height: `${h}%` }} />
              ))}
            </div>
          </div>
        </div>
      );
    case "telemetry":
      return (
        <div
          className={`flex-col justify-between rounded-2xl bg-white text-[#111214] p-4 shadow-[0_18px_40px_rgba(0,40,90,0.16)] shrink-0 ${className}`}
          style={style}
        >
          <div className="flex items-center justify-between">
            <span className="text-[11px] font-bold text-[#111214]">18ms p95</span>
            <span className="w-2 h-2 rounded-full bg-emerald-500" />
          </div>
          <div className="space-y-2 text-[10.5px]">
            <div className="flex justify-between text-slate-500">
              <span>CPU Load</span>
              <span className="font-mono font-semibold text-[#111214]">24%</span>
            </div>
            <div className="flex justify-between text-slate-500">
              <span>Memory</span>
              <span className="font-mono font-semibold text-[#111214]">42%</span>
            </div>
            <div className="flex justify-between text-slate-500">
              <span>Open Bugs</span>
              <span className="font-mono font-semibold text-[#0D80D8]">3</span>
            </div>
          </div>
        </div>
      );
    case "ai":
      return (
        <div
          className={`flex-col justify-between rounded-2xl bg-gradient-to-br from-[#0B4A8B] to-[#0D80D8] text-white p-4 shadow-[0_20px_44px_rgba(0,40,90,0.22)] border border-white/20 shrink-0 ${className}`}
          style={style}
        >
          <div className="inline-flex items-center gap-1.5 px-2 py-0.5 rounded-full bg-white/15 w-fit text-[10px] font-medium">
            <Sparkles size={11} className="text-[#D9FF5B]" />
            <span>AI Copilot</span>
          </div>
          <div>
            <div className="text-[11px] text-white/75 mb-1">Root cause in</div>
            <div className="font-['Sora',sans-serif] text-2xl font-bold text-[#D9FF5B]">&lt; 90s</div>
            <div className="mt-2 pt-2 border-t border-white/15 flex items-center justify-between text-[10px] text-white/85">
              <span>Auto-triaged</span>
              <span className="font-mono">OK</span>
            </div>
          </div>
        </div>
      );
    case "chart":
      return (
        <div
          className={`flex-col justify-between rounded-2xl bg-white text-[#111214] p-4 shadow-[0_22px_48px_rgba(0,40,90,0.2)] shrink-0 ${className}`}
          style={style}
        >
          <div className="text-[11.5px] font-semibold leading-snug text-[#111214]">
            Intelligence in <br />Every Metric
          </div>
          <svg viewBox="0 0 160 64" className="w-full h-16 overflow-visible">
            <defs>
              <linearGradient id="skyArea" x1="0" y1="0" x2="0" y2="1">
                <stop offset="0%" stopColor="#0D80D8" stopOpacity="0.35" />
                <stop offset="100%" stopColor="#0D80D8" stopOpacity="0.02" />
              </linearGradient>
            </defs>
            <path
              d="M0 54 C 25 50, 40 36, 65 38 C 90 40, 105 18, 130 20 C 145 21, 152 10, 160 8 L 160 64 L 0 64 Z"
              fill="url(#skyArea)"
            />
            <path
              d="M0 54 C 25 50, 40 36, 65 38 C 90 40, 105 18, 130 20 C 145 21, 152 10, 160 8"
              fill="none"
              stroke="#0D80D8"
              strokeWidth="2.5"
              strokeLinecap="round"
            />
          </svg>
        </div>
      );
    case "observability":
      return (
        <div
          className={`flex-col justify-between rounded-2xl bg-[#111214] text-white p-4.5 shadow-[0_24px_52px_rgba(0,0,0,0.3)] shrink-0 ${className}`}
          style={style}
        >
          <div className="text-[13px] font-medium leading-snug text-white/95">
            Observability{" "}
            <span className="inline-flex items-center justify-center w-4 h-4 rounded-full bg-[#D9FF5B] text-[#111214] align-middle mx-0.5">
              <Zap size={10} />
            </span>{" "}
            that Combines Telemetry, Bugs, and AI Root-Cause
          </div>
          <div className="flex items-center justify-between text-[10.5px] text-white/60">
            <span>FastAPI + Next.js</span>
            <span className="text-[#D9FF5B] font-mono font-semibold">LIVE</span>
          </div>
        </div>
      );
    case "connect":
      return (
        <div
          className={`flex-col items-center justify-center text-center rounded-2xl bg-white/25 backdrop-blur-md border border-white/40 text-white p-4 shadow-[0_18px_40px_rgba(0,40,90,0.14)] shrink-0 ${className}`}
          style={style}
        >
          <div className="w-9 h-9 rounded-full bg-white text-[#0D80D8] flex items-center justify-center mb-3 shadow-sm">
            <Plus size={18} />
          </div>
          <div className="text-[12.5px] font-semibold">Connect App</div>
          <div className="text-[10.5px] text-white/85 mt-1">Zero-code setup in 60s</div>
        </div>
      );
    case "events":
      return (
        <div
          className={`flex-col justify-between rounded-2xl bg-white text-[#111214] p-4 shadow-[0_18px_40px_rgba(0,40,90,0.16)] shrink-0 ${className}`}
          style={style}
        >
          <div className="flex flex-wrap gap-1">
            <span className="px-2 py-0.5 rounded-full bg-slate-100 text-[9.5px] font-medium text-slate-600">Logs</span>
            <span className="px-2 py-0.5 rounded-full bg-slate-100 text-[9.5px] font-medium text-slate-600">Traces</span>
            <span className="px-2 py-0.5 rounded-full bg-[#D9FF5B]/60 text-[9.5px] font-semibold text-[#111214]">Bugs</span>
          </div>
          <div>
            <div className="font-['Sora',sans-serif] text-2xl font-bold text-[#111214]">520k+</div>
            <div className="text-[10px] text-slate-500">Events analyzed / mo</div>
          </div>
        </div>
      );
  }
}

function HeroCardsShowcase() {
  const scrollRef = useRef<HTMLDivElement>(null);
  const pausedRef = useRef(false);
  const resumeTimerRef = useRef<ReturnType<typeof setTimeout> | null>(null);

  useEffect(() => {
    const el = scrollRef.current;
    if (!el) return;

    let rafId = 0;
    let carry = 0;

    const tick = () => {
      if (!pausedRef.current && el.scrollWidth > el.clientWidth) {
        carry += 0.45; // slow smooth scroll (~27px/sec at 60fps)
        if (carry >= 1) {
          const step = Math.floor(carry);
          carry -= step;
          el.scrollLeft += step;
          const half = el.scrollWidth / 2;
          if (el.scrollLeft >= half) {
            el.scrollLeft -= half;
          }
        }
      }
      rafId = requestAnimationFrame(tick);
    };

    rafId = requestAnimationFrame(tick);
    return () => {
      cancelAnimationFrame(rafId);
      if (resumeTimerRef.current) clearTimeout(resumeTimerRef.current);
    };
  }, []);

  const pauseAutoScroll = () => {
    pausedRef.current = true;
    if (resumeTimerRef.current) clearTimeout(resumeTimerRef.current);
  };

  const scheduleResume = () => {
    if (resumeTimerRef.current) clearTimeout(resumeTimerRef.current);
    resumeTimerRef.current = setTimeout(() => {
      pausedRef.current = false;
    }, 1800);
  };

  return (
    <>
      {/* Mobile: Horizontal scrollable + slow auto-scrolling track with ALL 7 cards */}
      <div
        ref={scrollRef}
        onTouchStart={pauseAutoScroll}
        onTouchEnd={scheduleResume}
        onPointerDown={pauseAutoScroll}
        onPointerUp={scheduleResume}
        onMouseEnter={pauseAutoScroll}
        onMouseLeave={scheduleResume}
        className="sm:hidden flex items-stretch gap-3 overflow-x-auto touch-pan-x pb-3 px-1 [scrollbar-width:none] [&::-webkit-scrollbar]:hidden"
      >
        {[...HERO_CARD_CONFIGS, ...HERO_CARD_CONFIGS].map((card, idx) => (
          <HeroCardItem
            key={`${card.id}-${idx}`}
            id={card.id}
            className="flex w-[162px] h-[156px]"
          />
        ))}
      </div>

      {/* Tablet / Desktop: 3D Curved Perspective Arc */}
      <div
        className="hidden sm:flex items-center justify-center gap-2.5 sm:gap-3.5 pb-4"
        style={{ perspective: "1400px" }}
      >
        {HERO_CARD_CONFIGS.map((card) => (
          <HeroCardItem
            key={card.id}
            id={card.id}
            className={card.desktopClass}
            style={{ transform: card.desktopTransform }}
          />
        ))}
      </div>
    </>
  );
}

/* ═══════════════════════════════════════════════════════════════
   1. HERO SECTION WITH INTEGRATED NAVBAR, CLOUDS & 3D CARD ARC
   ═══════════════════════════════════════════════════════════════ */
function HeroWithNavbar() {
  const [modulesOpen, setModulesOpen] = useState(false);
  const [mobileMenuOpen, setMobileMenuOpen] = useState(false);

  const moduleLinks = [
    { name: "Overview Dashboard", href: "/dashboard", desc: "Unified health & telemetry" },
    { name: "AI Incident Copilot", href: "/ai-dashboard", desc: "Root-cause analysis in < 90s" },
    { name: "Uptime & SLA", href: "/uptime", desc: "24/7 endpoint & ping checks" },
    { name: "Bug Tracker", href: "/bugs", desc: "Automated error grouping" },
    { name: "Sprint Kanban", href: "/kanban", desc: "Issue triage & workflows" },
    { name: "Live Logs", href: "/logs", desc: "Real-time log streaming" },
    { name: "Infrastructure", href: "/infrastructure", desc: "CPU, RAM & cluster mesh" },
    { name: "Product Roadmap", href: "/roadmap", desc: "Milestones & releases" },
  ];

  return (
    <div className="p-2 sm:p-4 lg:p-5 bg-white">
      <section
        className="relative rounded-[26px] sm:rounded-[34px] overflow-hidden text-white shadow-[0_24px_64px_rgba(0,102,192,0.18)]"
        style={{
          background:
            "linear-gradient(180deg, #005FB8 0%, #0D80D8 38%, #2E9DF0 68%, #8FD2FB 94%, #CBEAFC 100%)",
        }}
      >
        {/* Atmospheric Sky Glow & Cloud Layers */}
        <div className="pointer-events-none select-none absolute inset-0 overflow-hidden">
          <div
            className="absolute -top-32 left-1/2 -translate-x-1/2 w-[900px] h-[420px] rounded-full opacity-30 blur-3xl"
            style={{ background: "radial-gradient(circle, #5CC3FF 0%, transparent 70%)" }}
          />
          {/* Cloud puffs at the bottom */}
          <div className="absolute -bottom-16 -left-20 w-[420px] h-[220px] rounded-full bg-white/65 blur-2xl" />
          <div className="absolute -bottom-12 left-[12%] w-[360px] h-[190px] rounded-full bg-white/80 blur-2xl" />
          <div className="absolute -bottom-14 left-[34%] w-[460px] h-[210px] rounded-full bg-white/75 blur-2xl" />
          <div className="absolute -bottom-12 right-[14%] w-[380px] h-[200px] rounded-full bg-white/80 blur-2xl" />
          <div className="absolute -bottom-16 -right-16 w-[420px] h-[220px] rounded-full bg-white/65 blur-2xl" />
          <div className="absolute bottom-0 inset-x-0 h-28 bg-gradient-to-t from-white/75 via-white/25 to-transparent" />
        </div>

        {/* ── INTEGRATED NAVBAR ── */}
        <header className="relative z-30 max-w-[1260px] mx-auto px-5 sm:px-8 lg:px-10 pt-5 sm:pt-6 pb-4 flex items-center justify-between">
          {/* Brand Logo */}
          <Link href="/" className="flex items-center gap-2.5 group shrink-0">
            <div className="w-8 h-8 rounded-lg bg-white/15 backdrop-blur-md border border-white/25 flex items-center justify-center">
              <span className="font-mono font-bold text-sm text-[#D9FF5B]">//</span>
            </div>
            <span className="font-['Sora',sans-serif] font-bold text-[17px] tracking-tight text-white">
              BREXAL
            </span>
          </Link>

          {/* Center Uppercase Nav Links */}
          <nav className="hidden lg:flex items-center gap-8 text-[11.5px] font-semibold tracking-[0.14em] uppercase text-white/85">
            <Link href="/" className="hover:text-white transition-colors">
              Home
            </Link>
            <Link href="#features" className="hover:text-white transition-colors">
              Features
            </Link>
            <Link href="#about" className="hover:text-white transition-colors">
              About Us
            </Link>
            <div
              className="relative"
              onMouseEnter={() => setModulesOpen(true)}
              onMouseLeave={() => setModulesOpen(false)}
            >
              <button
                type="button"
                onClick={() => setModulesOpen((v) => !v)}
                className="flex items-center gap-1 hover:text-white transition-colors uppercase tracking-[0.14em] cursor-pointer"
              >
                <span>Modules</span>
                <ChevronDown size={13} className="opacity-80" />
              </button>

              {modulesOpen && (
                <div className="absolute top-full left-1/2 -translate-x-1/2 pt-3 w-[440px]">
                  <div className="p-3 rounded-2xl bg-white text-[#111214] shadow-[0_20px_50px_rgba(0,0,0,0.18)] border border-slate-100 grid grid-cols-2 gap-1.5 normal-case tracking-normal">
                    {moduleLinks.map((m) => (
                      <Link
                        key={m.href}
                        href={m.href}
                        className="p-2.5 rounded-xl hover:bg-slate-50 transition-colors text-left"
                      >
                        <div className="text-[12.5px] font-semibold text-[#111214]">{m.name}</div>
                        <div className="text-[11px] text-slate-500">{m.desc}</div>
                      </Link>
                    ))}
                  </div>
                </div>
              )}
            </div>
          </nav>

          {/* Right Action Pill */}
          <div className="hidden sm:flex items-center gap-3 shrink-0">
            <Link
              href="/login"
              className="text-[12px] font-semibold tracking-[0.08em] uppercase text-white/90 hover:text-white px-3 py-2 transition-colors"
            >
              Sign In
            </Link>
            <Link
              href="/register"
              className="px-5 py-2.5 rounded-full bg-[#D9FF5B] hover:bg-[#CEFF38] text-[#111214] text-[11.5px] font-bold tracking-[0.08em] uppercase transition-all shadow-[0_6px_20px_rgba(217,255,91,0.3)] active:scale-[0.98]"
            >
              Get Started
            </Link>
          </div>

          {/* Mobile Hamburger */}
          <button
            type="button"
            onClick={() => setMobileMenuOpen((v) => !v)}
            className="lg:hidden p-2 rounded-lg bg-white/10 hover:bg-white/20 text-white transition-colors"
            aria-label="Toggle menu"
          >
            {mobileMenuOpen ? <X size={20} /> : <Menu size={20} />}
          </button>
        </header>

        {/* Mobile Drawer */}
        {mobileMenuOpen && (
          <div className="relative z-30 lg:hidden mx-3 mb-4 p-4 rounded-2xl bg-white/95 backdrop-blur-md text-[#111214] shadow-xl space-y-1.5">
            <Link href="#features" onClick={() => setMobileMenuOpen(false)} className="block px-3 py-2.5 rounded-xl font-semibold text-sm hover:bg-slate-100">
              Features
            </Link>
            <Link href="#about" onClick={() => setMobileMenuOpen(false)} className="block px-3 py-2.5 rounded-xl font-semibold text-sm hover:bg-slate-100">
              About Us
            </Link>
            <Link href="#pricing" onClick={() => setMobileMenuOpen(false)} className="block px-3 py-2.5 rounded-xl font-semibold text-sm hover:bg-slate-100">
              Pricing
            </Link>
            <Link href="/dashboard" onClick={() => setMobileMenuOpen(false)} className="block px-3 py-2.5 rounded-xl font-semibold text-sm hover:bg-slate-100">
              Live Dashboard
            </Link>
            <div className="pt-2 grid grid-cols-2 gap-2">
              <Link href="/login" onClick={() => setMobileMenuOpen(false)} className="text-center py-2.5 rounded-full border border-slate-200 text-xs font-bold uppercase">
                Sign In
              </Link>
              <Link href="/register" onClick={() => setMobileMenuOpen(false)} className="text-center py-2.5 rounded-full bg-[#D9FF5B] text-[#111214] text-xs font-bold uppercase">
                Get Started
              </Link>
            </div>
          </div>
        )}

        {/* ── HERO HEADLINE & CTAs ── */}
        <div className="relative z-20 max-w-[920px] mx-auto px-4 sm:px-8 pt-6 sm:pt-12 pb-6 sm:pb-8 text-center">
          <h1 className="font-['Sora',sans-serif] text-[30px] sm:text-[52px] md:text-[62px] font-semibold tracking-[-0.035em] leading-[1.08] text-white mb-4 sm:mb-5">
            Intelligent app monitoring <br className="hidden sm:inline" />
            with AI and real-time clarity
          </h1>
          <p className="font-['Inter',sans-serif] text-[14px] sm:text-[16.5px] text-white/85 max-w-[580px] mx-auto leading-relaxed mb-7 sm:mb-8">
            We help engineering teams prevent downtime through live server telemetry, sprint bug tracking, and automated root-cause analysis.
          </p>

          <div className="flex flex-col sm:flex-row items-stretch sm:items-center justify-center gap-3 sm:gap-3.5 max-w-[320px] sm:max-w-none mx-auto">
            <Link
              href="/dashboard"
              className="px-6 py-3 rounded-full bg-[#064E94]/70 hover:bg-[#064E94]/90 border border-white/20 backdrop-blur-md text-white text-[11.5px] font-bold tracking-[0.1em] uppercase transition-all active:scale-[0.98] text-center"
            >
              View Demo
            </Link>
            <Link
              href="/register"
              className="pl-6 pr-2 py-2 rounded-full bg-[#D9FF5B] hover:bg-[#CEFF38] text-[#111214] text-[11.5px] font-bold tracking-[0.08em] uppercase transition-all flex items-center justify-between sm:justify-center gap-3 shadow-[0_8px_24px_rgba(217,255,91,0.35)] active:scale-[0.98]"
            >
              <span className="flex-1 sm:flex-initial text-center pl-4 sm:pl-0">Get Started</span>
              <span className="w-7 h-7 rounded-full bg-[#111214] text-white flex items-center justify-center shrink-0">
                <ArrowUpRight size={14} />
              </span>
            </Link>
          </div>
        </div>

        {/* ── 3D CURVED CARD ARC OVER CLOUDS ── */}
        <div className="relative z-20 max-w-[1280px] mx-auto px-3 sm:px-6 pt-2 sm:pt-4 pb-6 sm:pb-8">
          <HeroCardsShowcase />

          {/* Rating / Social Proof */}
          <div className="mt-3 text-center">
            <div className="text-[11.5px] font-medium text-[#111214]/75 mb-1">
              Rated 4.9/5 by 4,900+ engineering teams
            </div>
            <div className="flex items-center justify-center gap-1 text-amber-400">
              {Array.from({ length: 5 }).map((_, i) => (
                <Star key={i} size={13} fill="currentColor" strokeWidth={0} />
              ))}
            </div>
          </div>
        </div>
      </section>
    </div>
  );
}

/* ═══════════════════════════════════════════════════════════════
   2. TECH STACK & INTEGRATIONS MARQUEE STRIP
   ═══════════════════════════════════════════════════════════════ */
function IntegrationsStrip() {
  const items = [
    { name: "FastAPI", icon: Zap },
    { name: "Next.js", icon: Layers },
    { name: "PostgreSQL", icon: Server },
    { name: "OpenTelemetry", icon: Activity },
    { name: "GitHub", icon: GitBranch },
    { name: "Kubernetes", icon: Cpu },
    { name: "REST API", icon: Terminal },
  ];

  return (
    <section className="py-8 sm:py-10 bg-white border-b border-slate-100 overflow-hidden">
      <div className="max-w-[1200px] mx-auto px-6 flex flex-wrap items-center justify-center gap-8 sm:gap-12 text-slate-400">
        {items.map(({ name, icon: Icon }) => (
          <div key={name} className="flex items-center gap-2 text-[14px] font-semibold tracking-tight hover:text-slate-600 transition-colors">
            <Icon size={17} className="text-slate-400" />
            <span>{name}</span>
          </div>
        ))}
      </div>
    </section>
  );
}

/* ═══════════════════════════════════════════════════════════════
   3. ABOUT SECTION + 3-COLUMN BENTO GRID (EXACT REFERENCE LAYOUT)
   ═══════════════════════════════════════════════════════════════ */
function AboutBentoSection() {
  return (
    <section id="about" className="py-16 sm:py-24 px-4 sm:px-8 bg-white">
      <div className="max-w-[1160px] mx-auto">
        {/* Eyebrow + Headline */}
        <div className="text-center max-w-[780px] mx-auto mb-12 sm:mb-16">
          <div className="inline-flex items-center gap-2 text-[11px] font-bold tracking-[0.18em] uppercase text-slate-500 mb-5">
            <span className="w-1.5 h-1.5 rounded-full bg-[#111214]" />
            <span>About BREXAL</span>
          </div>

          <h2 className="font-['Sora',sans-serif] text-[28px] sm:text-[42px] md:text-[48px] font-medium tracking-[-0.03em] leading-[1.16] text-[#111214]">
            An intelligent reliability platform{" "}
            <br className="hidden sm:inline" />
            dedicated to keeping apps{" "}
            <span className="inline-flex items-center justify-center w-8 h-8 sm:w-10 sm:h-10 rounded-full bg-[#38BDF8]/25 text-[#0D80D8] align-middle mx-1">
              <TrendingUp size={18} />
            </span>{" "}
            smarter{" "}
            <span className="block sm:inline text-[#8E94A0]">
              and{" "}
              <span className="inline-flex items-center justify-center w-8 h-8 sm:w-10 sm:h-10 rounded-full bg-[#D9FF5B] text-[#111214] align-middle mx-1">
                <Lightbulb size={18} />
              </span>{" "}
              self-healing
            </span>
          </h2>
        </div>

        {/* 3-Column Bento Grid */}
        <div className="grid grid-cols-1 md:grid-cols-3 gap-5">
          {/* Left Column: Blue Sky Card */}
          <div
            className="relative rounded-[24px] p-5 flex flex-col justify-between min-h-[340px] overflow-hidden shadow-[0_12px_36px_rgba(13,128,216,0.14)]"
            style={{
              background: "linear-gradient(160deg, #0A66C2 0%, #2496EB 55%, #7CC8F8 100%)",
            }}
          >
            <div className="flex items-center justify-between text-white">
              <span className="font-['Sora',sans-serif] font-bold text-lg tracking-tight">
                BREXAL
              </span>
              <Link
                href="/uptime"
                className="w-9 h-9 rounded-xl bg-white text-[#111214] flex items-center justify-center shadow-sm hover:scale-105 transition-transform"
                aria-label="Open Uptime Monitor"
              >
                <BarChart2 size={17} />
              </Link>
            </div>

            <div className="mt-20 rounded-2xl bg-white p-5 text-[#111214] shadow-lg">
              <div className="font-['Sora',sans-serif] text-[38px] font-semibold tracking-tight leading-none mb-2">
                60s
              </div>
              <p className="text-[13px] text-slate-500 leading-relaxed">
                Zero-code setup to connect servers, APIs, logs, and automated health checks.
              </p>
            </div>
          </div>

          {/* Middle Column: Soft Gray Commitment Card */}
          <div className="rounded-[24px] bg-[#F4F5F7] p-6 flex flex-col justify-between min-h-[340px]">
            <div>
              <div className="text-[12.5px] font-medium text-slate-500 mb-3">
                Commitment to uptime
              </div>
              <div className="font-['Sora',sans-serif] text-[48px] font-semibold tracking-tight text-[#111214] leading-none">
                99.98%
              </div>
            </div>

            <div className="mt-10">
              <div className="flex -space-x-2.5 mb-4">
                {[
                  { initials: "AK", bg: "bg-[#0D80D8] text-white" },
                  { initials: "SR", bg: "bg-[#111214] text-[#D9FF5B]" },
                  { initials: "MJ", bg: "bg-emerald-600 text-white" },
                  { initials: "NP", bg: "bg-amber-500 text-white" },
                ].map((av) => (
                  <div
                    key={av.initials}
                    className={`w-9 h-9 rounded-full border-2 border-[#F4F5F7] flex items-center justify-center text-[11px] font-bold ${av.bg}`}
                  >
                    {av.initials}
                  </div>
                ))}
              </div>
              <p className="text-[13px] text-slate-600 leading-relaxed">
                &ldquo;BREXAL&apos;s AI copilot completely reshaped how we resolve production incidents. It&apos;s fast, intelligent, and seamless.&rdquo;
              </p>
            </div>
          </div>

          {/* Right Column: Stacked Lime + Black Cards */}
          <div className="flex flex-col gap-5 min-h-[340px]">
            {/* Top Lime Card */}
            <div className="flex-1 rounded-[24px] bg-[#D9FF5B] p-6 flex flex-col justify-between text-[#111214]">
              <div>
                <div className="text-[12.5px] font-semibold text-[#111214]/75 mb-2">
                  Telemetry Events
                </div>
                <div className="font-['Sora',sans-serif] text-[44px] font-semibold tracking-tight leading-none">
                  520k+
                </div>
              </div>
              <p className="text-[13px] text-[#111214]/80 leading-relaxed mt-6">
                Logs, traces, and bug reports analyzed monthly to power proactive app maintenance.
              </p>
            </div>

            {/* Bottom Dark Card */}
            <div className="rounded-[24px] bg-[#111214] text-white px-6 py-5 flex items-center justify-between">
              <span className="text-[13.5px] font-medium text-white/80">
                Platform Modules
              </span>
              <span className="font-['Sora',sans-serif] text-[34px] font-semibold tracking-tight">
                12+
              </span>
            </div>
          </div>
        </div>
      </div>
    </section>
  );
}

/* ═══════════════════════════════════════════════════════════════
   4. PLATFORM MODULES SHOWCASE (REAL APP ROUTES)
   ═══════════════════════════════════════════════════════════════ */
function PlatformModulesSection() {
  const [showSection, setShowSection] = useState(false);
  const [openTitles, setOpenTitles] = useState<string[]>([]);

  const modules = [
    {
      title: "AI Incident Copilot",
      desc: "Correlates stack traces, recent commits, and server spikes to pinpoint root causes in under 90 seconds.",
      href: "/ai-dashboard",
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
      href: "/uptime",
      icon: Activity,
      badge: "99.98% SLA",
      metric: "15s Check Intervals",
      highlights: [
        "HTTP, HTTPS & API endpoint health checks",
        "Response-time & p95 latency tracking",
        "Shareable public status pages (/status)",
      ],
    },
    {
      title: "Bug Tracking & Kanban",
      desc: "Capture runtime exceptions automatically and move issues seamlessly through sprint Kanban boards.",
      href: "/bugs",
      icon: Bug,
      badge: "Triage",
      metric: "Zero-Friction Triage",
      highlights: [
        "Auto-grouped runtime errors & deduping",
        "Drag-and-drop Sprint Kanban board",
        "Priority, assignee & SLA tracking",
      ],
    },
    {
      title: "Live Logs & Telemetry",
      desc: "Stream, filter, and search structured application logs alongside CPU, memory, and disk metrics.",
      href: "/logs",
      icon: Terminal,
      badge: "Real-Time",
      metric: "520k+ Events / mo",
      highlights: [
        "Live log tailing with instant keyword filters",
        "Correlated CPU, RAM & disk telemetry",
        "API ingestion keys for any backend",
      ],
    },
    {
      title: "Infrastructure Mesh",
      desc: "Monitor FastAPI services, Next.js frontends, databases, and background workers from one topology view.",
      href: "/infrastructure",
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
      href: "/roadmap",
      icon: Map,
      badge: "Planning",
      metric: "Team-Wide Sync",
      highlights: [
        "Planned maintenance windows & notifications",
        "Interactive product & release roadmap",
        "Team roles, invites & shared inbox",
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
      <div className="max-w-[1160px] mx-auto">
        <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-5">
          <div>
            <div className="inline-flex items-center gap-2 text-[11px] font-bold tracking-[0.18em] uppercase text-[#0D80D8] mb-2.5">
              <span className="w-1.5 h-1.5 rounded-full bg-[#0D80D8]" />
              <span>Unified Platform</span>
            </div>
            <h2 className="font-['Sora',sans-serif] text-[25px] sm:text-[36px] font-semibold tracking-tight text-[#111214]">
              Everything your engineering team needs
            </h2>
          </div>

          <div className="flex items-center gap-3 shrink-0">
            <button
              type="button"
              aria-expanded={showSection}
              aria-label={showSection ? "Hide features" : "Show features"}
              onClick={() => setShowSection((v) => !v)}
              className={`w-11 h-11 rounded-full flex items-center justify-center border transition-all cursor-pointer shadow-xs ${
                showSection
                  ? "bg-[#111214] text-[#D9FF5B] border-[#111214]"
                  : "bg-[#D9FF5B] text-[#111214] border-[#D9FF5B] hover:bg-[#CEFF38]"
              }`}
            >
              {showSection ? <Minus size={20} /> : <Plus size={20} />}
            </button>
          </div>
        </div>

        {showSection && (
          <div className="mt-10">
            {/* Mobile: Clean non-card interactive list */}
            <div className="md:hidden divide-y divide-slate-200/80 border-y border-slate-200/80">
              {modules.map(({ title, desc, href, icon: Icon, badge, metric, highlights }) => {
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
                        <div
                          className={`w-9 h-9 rounded-xl flex items-center justify-center shrink-0 transition-colors ${
                            isOpen ? "bg-[#D9FF5B] text-[#111214]" : "bg-[#0D80D8]/10 text-[#0D80D8]"
                          }`}
                        >
                          <Icon size={18} />
                        </div>
                        <div className="min-w-0">
                          <div className="font-['Sora',sans-serif] text-[15.5px] font-semibold text-[#111214] truncate">
                            {title}
                          </div>
                          <div className="text-[11px] font-medium text-slate-500">{badge}</div>
                        </div>
                      </div>
                      <span
                        className={`w-8 h-8 rounded-full flex items-center justify-center shrink-0 transition-colors ${
                          isOpen ? "bg-[#111214] text-[#D9FF5B]" : "bg-slate-200/70 text-[#111214]"
                        }`}
                      >
                        {isOpen ? <Minus size={16} /> : <Plus size={16} />}
                      </span>
                    </button>

                    {isOpen && (
                      <div className="mt-3 pl-12 pr-1 space-y-3">
                        <p className="text-[13px] text-slate-600 leading-relaxed">{desc}</p>
                        <div className="inline-flex items-center gap-1.5 px-2.5 py-1 rounded-full bg-[#0D80D8]/10 text-[#0D80D8] text-[11px] font-bold">
                          <Zap size={12} />
                          <span>{metric}</span>
                        </div>
                        <ul className="space-y-1.5">
                          {highlights.map((item) => (
                            <li key={item} className="flex items-start gap-2 text-[12.5px] text-slate-600">
                              <span className="w-4 h-4 rounded-full bg-[#D9FF5B] text-[#111214] flex items-center justify-center shrink-0 mt-0.5">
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
              {modules.map(({ title, desc, href, icon: Icon, badge, metric, highlights }) => {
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
                    className={`group rounded-[22px] bg-white p-6 border transition-all flex flex-col justify-between cursor-pointer text-left select-none ${
                      isOpen
                        ? "border-[#0D80D8] ring-2 ring-[#0D80D8]/15 shadow-[0_20px_48px_rgba(13,128,216,0.14)]"
                        : "border-slate-200/80 hover:border-[#0D80D8]/40 hover:shadow-[0_16px_40px_rgba(13,128,216,0.08)]"
                    }`}
                  >
                    <div>
                      <div className="flex items-center justify-between mb-5">
                        <div
                          className={`w-11 h-11 rounded-2xl flex items-center justify-center transition-colors ${
                            isOpen
                              ? "bg-[#D9FF5B] text-[#111214]"
                              : "bg-[#0D80D8]/10 text-[#0D80D8] group-hover:bg-[#D9FF5B] group-hover:text-[#111214]"
                          }`}
                        >
                          <Icon size={20} />
                        </div>
                        <span className="px-2.5 py-1 rounded-full bg-slate-100 text-[10.5px] font-semibold text-slate-600">
                          {badge}
                        </span>
                      </div>
                      <h3 className="font-['Sora',sans-serif] text-[18px] font-semibold text-[#111214] mb-2">
                        {title}
                      </h3>
                      <p className="text-[13.5px] text-slate-500 leading-relaxed">
                        {desc}
                      </p>
                    </div>

                    {isOpen && (
                      <div
                        className="mt-5 pt-4 border-t border-slate-100 space-y-3"
                        onClick={(e) => e.stopPropagation()}
                      >
                        <div className="inline-flex items-center gap-1.5 px-2.5 py-1 rounded-full bg-[#0D80D8]/10 text-[#0D80D8] text-[11px] font-bold">
                          <Zap size={12} />
                          <span>{metric}</span>
                        </div>
                        <ul className="space-y-2">
                          {highlights.map((item) => (
                            <li key={item} className="flex items-start gap-2 text-[12.5px] text-slate-600">
                              <span className="w-4 h-4 rounded-full bg-[#D9FF5B] text-[#111214] flex items-center justify-center shrink-0 mt-0.5">
                                <Check size={10} />
                              </span>
                              <span>{item}</span>
                            </li>
                          ))}
                        </ul>
                        <div className="pt-2 flex items-center justify-end">
                          <button
                            type="button"
                            onClick={() => toggleTitle(title)}
                            className="w-9 h-9 rounded-full border border-slate-200 hover:bg-slate-50 text-[#111214] flex items-center justify-center transition-colors cursor-pointer"
                            aria-label="Collapse details"
                          >
                            <Minus size={15} />
                          </button>
                        </div>
                      </div>
                    )}

                    {!isOpen && (
                      <div className="mt-6 pt-4 border-t border-slate-100 flex items-center justify-between text-[12px] font-semibold text-[#0D80D8]">
                        <span>View details</span>
                        <span className="w-6 h-6 rounded-full bg-[#0D80D8]/10 text-[#0D80D8] group-hover:bg-[#D9FF5B] group-hover:text-[#111214] flex items-center justify-center transition-colors">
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
   4B. SYSTEM ARCHITECTURE DIAGRAM SECTION (CLEAR PROJECT FLOW)
   ═══════════════════════════════════════════════════════════════ */
function SystemArchitectureSection() {
  return (
    <section id="architecture" className="py-14 sm:py-20 px-4 sm:px-8 bg-white border-t border-slate-100">
      <div className="max-w-[1160px] mx-auto">
        <div className="text-center max-w-[700px] mx-auto mb-10 sm:mb-12">
          <div className="inline-flex items-center gap-2 text-[11px] font-bold tracking-[0.18em] uppercase text-[#0D80D8] mb-3">
            <span className="w-1.5 h-1.5 rounded-full bg-[#0D80D8]" />
            <span>System Architecture</span>
          </div>
          <h2 className="font-['Sora',sans-serif] text-[26px] sm:text-[36px] font-semibold tracking-tight text-[#111214]">
            How BREXAL works end-to-end
          </h2>
          <p className="text-[13.5px] sm:text-[15px] text-slate-500 mt-2">
            Clear step-by-step flow from your users and servers to FastAPI, Database, and AI Copilot.
          </p>
        </div>

        {/* Visual Project Flow Diagram */}
        <div className="grid grid-cols-1 lg:grid-cols-12 gap-4 items-center">
          {/* Left: Inputs (User + Server Agent) */}
          <div className="lg:col-span-3 space-y-3">
            <div className="rounded-2xl bg-[#F8FAFC] border border-slate-200/80 p-4">
              <span className="inline-block px-2.5 py-0.5 rounded-full bg-sky-100 text-[#005FB8] text-[10px] font-bold uppercase tracking-wider mb-2">
                1. User / Developer
              </span>
              <div className="font-['Sora',sans-serif] text-sm font-semibold text-[#111214]">
                Next.js Console (:3000)
              </div>
              <p className="text-xs text-slate-500 mt-1">
                Sign in, manage apps, view Health Score, Kanban, and AI Copilot.
              </p>
            </div>

            <div className="rounded-2xl bg-[#F8FAFC] border border-slate-200/80 p-4">
              <span className="inline-block px-2.5 py-0.5 rounded-full bg-sky-100 text-[#005FB8] text-[10px] font-bold uppercase tracking-wider mb-2">
                2. Target Server
              </span>
              <div className="font-['Sora',sans-serif] text-sm font-semibold text-[#111214]">
                nexvora_agent.py + OTLP
              </div>
              <p className="text-xs text-slate-500 mt-1">
                Streams CPU, RAM, Disk (60s) &amp; error logs using <code className="font-mono text-[#005FB8]">X-Nexvora-Key</code>.
              </p>
            </div>
          </div>

          {/* Connector 1 -> 3 */}
          <div className="lg:col-span-1 flex flex-col items-center justify-center gap-1 py-1">
            <span className="text-[10px] font-mono font-bold text-[#0D80D8] uppercase">API / Ingest</span>
            <div className="w-8 h-8 rounded-full bg-[#D9FF5B] text-[#111214] flex items-center justify-center font-bold text-sm rotate-90 lg:rotate-0 shadow-xs">
              →
            </div>
          </div>

          {/* Center: FastAPI Core */}
          <div className="lg:col-span-4 rounded-[24px] bg-[#111214] text-white p-5 shadow-[0_20px_50px_rgba(17,18,20,0.18)] space-y-3">
            <span className="inline-block px-2.5 py-0.5 rounded-full bg-[#D9FF5B] text-[#111214] text-[10px] font-bold uppercase tracking-wider">
              3. FastAPI Backend (:5000)
            </span>
            <div className="rounded-xl bg-white/10 p-3">
              <div className="text-xs font-semibold">Auth &amp; 20+ REST Routers</div>
              <div className="text-[11px] text-white/65 mt-0.5">Verifies JWT cookies &amp; client keys</div>
            </div>
            <div className="rounded-xl bg-white/10 p-3">
              <div className="text-xs font-semibold">APScheduler Background Jobs</div>
              <div className="text-[11px] text-white/65 mt-0.5">Pings app URLs every 5 min + Weekly CTO report</div>
            </div>
            <div className="rounded-xl bg-[#005FB8] p-3">
              <div className="text-xs font-semibold">Core Business Services</div>
              <div className="text-[11px] text-sky-100 mt-0.5">Uptime, Bugs, Kanban, Revenue &amp; SLA burn rate</div>
            </div>
          </div>

          {/* Connector 3 -> 4/5 */}
          <div className="lg:col-span-1 flex flex-col items-center justify-center gap-1 py-1">
            <span className="text-[10px] font-mono font-bold text-[#0D80D8] uppercase">Store &amp; AI</span>
            <div className="w-8 h-8 rounded-full bg-[#D9FF5B] text-[#111214] flex items-center justify-center font-bold text-sm rotate-90 lg:rotate-0 shadow-xs">
              →
            </div>
          </div>

          {/* Right: Database + AI/MLOps */}
          <div className="lg:col-span-3 space-y-3">
            <div className="rounded-2xl bg-[#F8FAFC] border border-slate-200/80 p-4">
              <span className="inline-block px-2.5 py-0.5 rounded-full bg-sky-100 text-[#005FB8] text-[10px] font-bold uppercase tracking-wider mb-2">
                4. Database (SQLAlchemy)
              </span>
              <div className="font-['Sora',sans-serif] text-sm font-semibold text-[#111214]">
                SQLite / PostgreSQL
              </div>
              <p className="text-xs text-slate-500 mt-1">
                Saves Apps, Uptime Checks, Metrics, Bugs &amp; OTLP Logs.
              </p>
            </div>

            <div className="rounded-2xl bg-[#0D80D8] text-white p-4 shadow-[0_14px_34px_rgba(13,128,216,0.22)]">
              <span className="inline-block px-2.5 py-0.5 rounded-full bg-[#D9FF5B] text-[#111214] text-[10px] font-bold uppercase tracking-wider mb-2">
                5. AI &amp; MLOps Engine
              </span>
              <div className="font-['Sora',sans-serif] text-sm font-semibold">
                Gemini AI + Pandas/NumPy
              </div>
              <p className="text-xs text-sky-100 mt-1">
                0–100 Health Score, 7-day failure prediction &amp; root cause in &lt; 90s.
              </p>
            </div>
          </div>
        </div>

        {/* Step 6: Feedback Loop */}
        <div className="mt-5 rounded-2xl bg-[#D9FF5B] px-5 py-3.5 text-center text-[#111214] text-xs sm:text-sm font-semibold">
          6. Live Output &amp; Alerts → Insights flow back to your Dashboard, Bug Kanban, and Email Alerts so teams fix issues before downtime.
        </div>
      </div>
    </section>
  );
}

/* ═══════════════════════════════════════════════════════════════
   5. PRICING SECTION
   ═══════════════════════════════════════════════════════════════ */
function PricingSection() {
  const plans = [
    {
      name: "Starter",
      price: "$0",
      period: "/month",
      desc: "For solo developers and side projects getting started with live monitoring.",
      features: [
        "Up to 3 monitored apps",
        "1-minute uptime checks",
        "Bug tracker & Kanban board",
        "7-day log retention",
      ],
      cta: "Start Free",
      href: "/register",
      highlight: false,
    },
    {
      name: "Pro",
      price: "$29",
      period: "/month",
      desc: "For growing engineering teams needing AI root-cause analysis and faster SLAs.",
      features: [
        "Unlimited monitored apps",
        "AI Incident Copilot (< 90s RCA)",
        "15-second telemetry intervals",
        "Team roles, inbox & roadmap",
      ],
      cta: "Get Started",
      href: "/register",
      highlight: true,
    },
    {
      name: "Enterprise",
      price: "Custom",
      period: "",
      desc: "Dedicated infrastructure, custom retention, and priority engineering support.",
      features: [
        "Dedicated cluster & SSO",
        "Custom data retention",
        "99.99% uptime SLA guarantee",
        "24/7 priority support",
      ],
      cta: "Contact Sales",
      href: "/dashboard",
      highlight: false,
    },
  ];

  return (
    <section id="pricing" className="py-16 sm:py-24 px-4 sm:px-8 bg-white border-t border-slate-100">
      <div className="max-w-[1160px] mx-auto">
        <div className="text-center max-w-[600px] mx-auto mb-12">
          <div className="inline-flex items-center gap-2 text-[11px] font-bold tracking-[0.18em] uppercase text-slate-500 mb-3">
            <span className="w-1.5 h-1.5 rounded-full bg-[#111214]" />
            <span>Simple Pricing</span>
          </div>
          <h2 className="font-['Sora',sans-serif] text-[28px] sm:text-[38px] font-semibold tracking-tight text-[#111214]">
            Scale your reliability without surprises
          </h2>
        </div>

        <div className="grid grid-cols-1 md:grid-cols-3 gap-6">
          {plans.map((plan) => (
            <div
              key={plan.name}
              className={`rounded-[24px] p-7 flex flex-col justify-between border ${
                plan.highlight
                  ? "bg-[#111214] text-white border-[#111214] shadow-[0_24px_54px_rgba(17,18,20,0.18)]"
                  : "bg-[#F8FAFC] text-[#111214] border-slate-200/80"
              }`}
            >
              <div>
                <div className="flex items-center justify-between mb-4">
                  <span className="text-sm font-semibold">{plan.name}</span>
                  {plan.highlight && (
                    <span className="px-2.5 py-0.5 rounded-full bg-[#D9FF5B] text-[#111214] text-[10.5px] font-bold uppercase">
                      Most Popular
                    </span>
                  )}
                </div>
                <div className="flex items-baseline gap-1 mb-3">
                  <span className="font-['Sora',sans-serif] text-4xl font-bold">{plan.price}</span>
                  {plan.period && (
                    <span className={plan.highlight ? "text-white/60 text-sm" : "text-slate-500 text-sm"}>
                      {plan.period}
                    </span>
                  )}
                </div>
                <p className={`text-[13px] leading-relaxed mb-6 ${plan.highlight ? "text-white/75" : "text-slate-500"}`}>
                  {plan.desc}
                </p>

                <ul className="space-y-2.5 mb-8">
                  {plan.features.map((feat) => (
                    <li key={feat} className="flex items-center gap-2.5 text-[13px]">
                      <span
                        className={`w-4 h-4 rounded-full flex items-center justify-center shrink-0 ${
                          plan.highlight ? "bg-[#D9FF5B] text-[#111214]" : "bg-[#0D80D8]/15 text-[#0D80D8]"
                        }`}
                      >
                        <Check size={11} />
                      </span>
                      <span>{feat}</span>
                    </li>
                  ))}
                </ul>
              </div>

              <Link
                href={plan.href}
                className={`w-full py-3 rounded-full text-center text-xs font-bold uppercase tracking-wider transition-all ${
                  plan.highlight
                    ? "bg-[#D9FF5B] text-[#111214] hover:bg-[#CEFF38]"
                    : "bg-[#111214] text-white hover:bg-[#0D80D8]"
                }`}
              >
                {plan.cta}
              </Link>
            </div>
          ))}
        </div>
      </div>
    </section>
  );
}

/* ═══════════════════════════════════════════════════════════════
   6. FINAL CTA & FOOTER
   ═══════════════════════════════════════════════════════════════ */
function FinalCtaAndFooter() {
  return (
    <>
      <section className="px-4 sm:px-8 pb-14 bg-white">
        <div
          className="max-w-[1160px] mx-auto rounded-[28px] p-8 sm:p-14 text-center text-white relative overflow-hidden"
          style={{
            background: "linear-gradient(135deg, #005FB8 0%, #0D80D8 55%, #38BDF8 100%)",
          }}
        >
          <h2 className="font-['Sora',sans-serif] text-[28px] sm:text-[40px] font-semibold tracking-tight mb-4">
            Ready to keep every app healthy?
          </h2>
          <p className="text-[14.5px] sm:text-[16px] text-white/85 max-w-[540px] mx-auto mb-8">
            Connect your first application in 60 seconds and let BREXAL monitor uptime, bugs, and infrastructure automatically.
          </p>
          <div className="flex flex-wrap items-center justify-center gap-3.5">
            <Link
              href="/register"
              className="pl-6 pr-2 py-2 rounded-full bg-[#D9FF5B] hover:bg-[#CEFF38] text-[#111214] text-[11.5px] font-bold tracking-[0.08em] uppercase transition-all flex items-center gap-3"
            >
              <span>Get Started Free</span>
              <span className="w-7 h-7 rounded-full bg-[#111214] text-white flex items-center justify-center">
                <ArrowUpRight size={14} />
              </span>
            </Link>
            <Link
              href="/dashboard"
              className="px-6 py-3 rounded-full bg-white/15 hover:bg-white/25 border border-white/25 text-white text-[11.5px] font-bold tracking-[0.1em] uppercase transition-all"
            >
              Open Dashboard
            </Link>
          </div>
        </div>
      </section>

      <footer className="py-10 px-4 sm:px-8 bg-[#F8FAFC] border-t border-slate-200/70 text-[#111214]">
        <div className="max-w-[1160px] mx-auto flex flex-col sm:flex-row items-center justify-between gap-4 text-[12.5px] text-slate-500">
          <div className="flex items-center gap-2.5">
            <span className="font-mono font-bold text-[#0D80D8]">//</span>
            <span className="font-['Sora',sans-serif] font-bold text-[#111214]">BREXAL</span>
            <span>· Intelligent App Monitoring &amp; Maintenance</span>
          </div>
          <div className="flex flex-wrap items-center gap-6">
            <Link href="/dashboard" className="hover:text-[#111214] transition-colors">Dashboard</Link>
            <Link href="/uptime" className="hover:text-[#111214] transition-colors">Uptime</Link>
            <Link href="/bugs" className="hover:text-[#111214] transition-colors">Bugs</Link>
            <Link href="/ai-dashboard" className="hover:text-[#111214] transition-colors">AI Copilot</Link>
            <Link href="/login" className="hover:text-[#111214] transition-colors">Sign In</Link>
          </div>
          <div>&copy; {new Date().getFullYear()} BREXAL. All rights reserved.</div>
        </div>
      </footer>
    </>
  );
}

/* ═══════════════════════════════════════════════════════════════
   7. MAIN LANDING PAGE EXPORT
   ═══════════════════════════════════════════════════════════════ */
export default function LandingPage() {
  return (
    <div className="min-h-screen bg-white text-[#111214] antialiased overflow-x-hidden">
      <HeroWithNavbar />
      <IntegrationsStrip />
      <AboutBentoSection />
      <PlatformModulesSection />
      <SystemArchitectureSection />
      <PricingSection />
      <FinalCtaAndFooter />
    </div>
  );
}
