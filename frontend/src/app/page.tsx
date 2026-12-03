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
function ModuleStagePreview({ id }: { id: string }) {
  switch (id) {
    case "ai":
      return (
        <div className="rounded-2xl bg-[#1A1C20] border border-white/10 p-4 space-y-3 font-mono text-[11.5px]">
          <div className="flex items-center justify-between text-white/50 text-[10.5px]">
            <span>INCIDENT #412 · POST /api/checkout</span>
            <span className="px-2 py-0.5 rounded-full bg-[#D9FF5B]/15 text-[#D9FF5B] font-semibold">Resolved in 42s</span>
          </div>
          <div className="p-3 rounded-xl bg-rose-500/10 border border-rose-500/20 text-rose-300">
            TimeoutError: PoolExhausted at db/session.py:84 (p95 spiked to 4.2s)
          </div>
          <div className="p-3 rounded-xl bg-emerald-500/10 border border-emerald-500/20 text-emerald-300">
            AI Root Cause: Unclosed async connection in webhook retry loop. Suggested pool_size=20 + context manager.
          </div>
        </div>
      );
    case "uptime":
      return (
        <div className="rounded-2xl bg-[#1A1C20] border border-white/10 p-4 space-y-3">
          <div className="flex items-center justify-between text-xs">
            <span className="text-white/70 font-medium">api.brexal.io · 24h Window</span>
            <span className="font-mono font-bold text-[#D9FF5B]">99.98% UP · 18ms</span>
          </div>
          <div className="flex items-end gap-1 h-14">
            {[95, 98, 100, 99, 97, 100, 100, 96, 100, 99, 100, 98, 100, 100, 99, 100, 97, 100, 100, 99].map((v, i) => (
              <span
                key={i}
                className="flex-1 rounded-sm bg-[#38BDF8]"
                style={{ height: `${v}%`, opacity: v === 100 ? 0.95 : 0.65 }}
              />
            ))}
          </div>
          <div className="flex justify-between text-[10.5px] font-mono text-white/45">
            <span>24h ago</span>
            <span>US-East · EU-West · AP-South</span>
            <span>Now</span>
          </div>
        </div>
      );
    case "bugs":
      return (
        <div className="grid grid-cols-3 gap-2.5 text-[11px]">
          {[
            { col: "Triage", count: "2", items: ["Null auth header", "CORS preflight 403"] },
            { col: "In Progress", count: "1", items: ["OTLP batch retry"] },
            { col: "Resolved", count: "14", items: ["Redis leak #409"] },
          ].map((c) => (
            <div key={c.col} className="rounded-xl bg-[#1A1C20] border border-white/10 p-3 space-y-2">
              <div className="flex items-center justify-between text-white/60 font-semibold">
                <span>{c.col}</span>
                <span className="font-mono text-[#D9FF5B]">{c.count}</span>
              </div>
              {c.items.map((it) => (
                <div key={it} className="p-2 rounded-lg bg-white/5 text-white/90 text-[10.5px] leading-snug">
                  {it}
                </div>
              ))}
            </div>
          ))}
        </div>
      );
    case "logs":
      return (
        <div className="rounded-2xl bg-[#0B0C0E] border border-white/10 p-4 font-mono text-[11px] space-y-1.5">
          <div className="text-white/40">23:14:02.114 <span className="text-[#38BDF8]">INFO</span> GET /api/dashboard 200 · 14ms</div>
          <div className="text-white/40">23:14:03.408 <span className="text-[#D9FF5B]">WARN</span> worker.queue depth=42 (scaling +1)</div>
          <div className="text-white/40">23:14:04.019 <span className="text-emerald-400">OK</span> healthcheck.ap-south latency=18ms</div>
          <div className="text-white/40">23:14:05.882 <span className="text-[#38BDF8]">INFO</span> otlp.ingest spans=128 flushed</div>
        </div>
      );
    case "infra":
      return (
        <div className="space-y-2 text-xs">
          {[
            { node: "fastapi-core-prod", cpu: "24%", mem: "42%", status: "Healthy" },
            { node: "nextjs-edge-web", cpu: "18%", mem: "36%", status: "Healthy" },
            { node: "postgres-primary", cpu: "31%", mem: "58%", status: "Optimal" },
          ].map((n) => (
            <div key={n.node} className="rounded-xl bg-[#1A1C20] border border-white/10 px-3.5 py-2.5 flex items-center justify-between">
              <span className="font-mono text-white/90">{n.node}</span>
              <div className="flex items-center gap-3 font-mono text-[11px] text-white/60">
                <span>CPU {n.cpu}</span>
                <span>RAM {n.mem}</span>
                <span className="text-[#D9FF5B]">{n.status}</span>
              </div>
            </div>
          ))}
        </div>
      );
    default:
      return (
        <div className="space-y-2.5 text-xs">
          {[
            { q: "Q4", title: "Automated AI Patch PRs", state: "Shipped" },
            { q: "Q1", title: "Multi-Region SLA Failover", state: "In Review" },
            { q: "Q2", title: "Zero-Config OTLP Collector", state: "Planned" },
          ].map((r) => (
            <div key={r.title} className="rounded-xl bg-[#1A1C20] border border-white/10 px-3.5 py-2.5 flex items-center justify-between">
              <div className="flex items-center gap-2.5">
                <span className="font-mono text-[#38BDF8] font-bold">{r.q}</span>
                <span className="text-white/90 font-medium">{r.title}</span>
              </div>
              <span className="text-[10.5px] font-mono text-[#D9FF5B]">{r.state}</span>
            </div>
          ))}
        </div>
      );
  }
}

function PlatformModulesSection() {
  const [showSection, setShowSection] = useState(false);
  const [selectedId, setSelectedId] = useState("ai");

  const modules = [
    {
      id: "ai",
      index: "01",
      title: "AI Incident Copilot",
      desc: "Correlates stack traces, recent commits, and server spikes to pinpoint root causes in under 90 seconds.",
      href: "/ai-dashboard",
      routeLabel: "app.brexal.io/ai-dashboard",
      metric: "< 90s Root-Cause",
      highlights: [
        "Stack-trace & log correlation",
        "AI-suggested code fixes",
        "Instant severity scoring",
      ],
    },
    {
      id: "uptime",
      index: "02",
      title: "Uptime & SLA Monitor",
      desc: "Continuous multi-region HTTP, API, and latency checks with instant incident alerting and public status pages.",
      href: "/uptime",
      routeLabel: "app.brexal.io/uptime",
      metric: "99.98% SLA",
      highlights: [
        "15s endpoint health checks",
        "p95 latency tracking",
        "Public status pages",
      ],
    },
    {
      id: "bugs",
      index: "03",
      title: "Bug Tracking & Kanban",
      desc: "Capture runtime exceptions automatically and move issues seamlessly through sprint Kanban boards.",
      href: "/bugs",
      routeLabel: "app.brexal.io/bugs",
      metric: "Zero-Friction Triage",
      highlights: [
        "Auto-grouped exceptions",
        "Sprint Kanban workflows",
        "Priority & SLA tracking",
      ],
    },
    {
      id: "logs",
      index: "04",
      title: "Live Logs & Telemetry",
      desc: "Stream, filter, and search structured application logs alongside CPU, memory, and disk metrics.",
      href: "/logs",
      routeLabel: "app.brexal.io/logs",
      metric: "520k+ Events / mo",
      highlights: [
        "Real-time log tailing",
        "CPU, RAM & disk metrics",
        "API ingestion keys",
      ],
    },
    {
      id: "infra",
      index: "05",
      title: "Infrastructure Mesh",
      desc: "Monitor FastAPI services, Next.js frontends, databases, and background workers from one topology view.",
      href: "/infrastructure",
      routeLabel: "app.brexal.io/infrastructure",
      metric: "Full-Stack Visibility",
      highlights: [
        "Service-level telemetry",
        "Database & worker health",
        "Deployment diagnostics",
      ],
    },
    {
      id: "roadmap",
      index: "06",
      title: "Maintenance & Roadmap",
      desc: "Schedule maintenance windows, track release milestones, and collaborate across engineering teams.",
      href: "/roadmap",
      routeLabel: "app.brexal.io/roadmap",
      metric: "Team-Wide Sync",
      highlights: [
        "Maintenance windows",
        "Interactive release roadmap",
        "Team roles & shared inbox",
      ],
    },
  ];

  const activeModule = modules.find((m) => m.id === selectedId) || modules[0];

  return (
    <section id="features" className="py-14 sm:py-20 px-4 sm:px-8 bg-white border-t border-slate-100">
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

          <button
            type="button"
            aria-expanded={showSection}
            aria-label={showSection ? "Hide features" : "Show features"}
            onClick={() => setShowSection((v) => !v)}
            className={`w-11 h-11 rounded-full flex items-center justify-center border transition-all cursor-pointer shadow-xs shrink-0 ${
              showSection
                ? "bg-[#111214] text-[#D9FF5B] border-[#111214]"
                : "bg-[#D9FF5B] text-[#111214] border-[#D9FF5B] hover:bg-[#CEFF38]"
            }`}
          >
            {showSection ? <Minus size={20} /> : <Plus size={20} />}
          </button>
        </div>

        {showSection && (
          <div className="mt-10 grid grid-cols-1 lg:grid-cols-12 gap-8 lg:gap-10 items-start">
            {/* Left: Editorial Numbered Index */}
            <div className="lg:col-span-5 border-t border-slate-200">
              {modules.map((mod) => {
                const isSelected = mod.id === selectedId;
                return (
                  <div key={mod.id} className="border-b border-slate-200">
                    <button
                      type="button"
                      onClick={() => setSelectedId(mod.id)}
                      className="w-full py-4 flex items-center justify-between gap-4 text-left group cursor-pointer"
                    >
                      <div className="flex items-baseline gap-4 min-w-0">
                        <span
                          className={`font-mono text-xs font-bold transition-colors ${
                            isSelected ? "text-[#0D80D8]" : "text-slate-400 group-hover:text-slate-600"
                          }`}
                        >
                          {mod.index}
                        </span>
                        <span
                          className={`font-['Sora',sans-serif] text-[16px] sm:text-[17px] font-semibold truncate transition-colors ${
                            isSelected ? "text-[#111214]" : "text-slate-500 group-hover:text-[#111214]"
                          }`}
                        >
                          {mod.title}
                        </span>
                      </div>
                      <span
                        className={`w-2 h-2 rounded-full shrink-0 transition-all ${
                          isSelected ? "bg-[#0D80D8] scale-125" : "bg-transparent group-hover:bg-slate-300"
                        }`}
                      />
                    </button>

                    {/* Mobile Inline Stage */}
                    {isSelected && (
                      <div className="lg:hidden pb-5 space-y-4">
                        <p className="text-[13.5px] text-slate-600 leading-relaxed">{mod.desc}</p>
                        <div className="rounded-2xl bg-[#111214] p-4 text-white">
                          <ModuleStagePreview id={mod.id} />
                        </div>
                        <Link
                          href={mod.href}
                          className="inline-flex items-center gap-2 px-5 py-2.5 rounded-full bg-[#D9FF5B] text-[#111214] text-xs font-bold uppercase tracking-wider"
                        >
                          <span>Open Module</span>
                          <ArrowUpRight size={14} />
                        </Link>
                      </div>
                    )}
                  </div>
                );
              })}
            </div>

            {/* Right: Desktop Interactive Live Product Stage */}
            <div className="hidden lg:block lg:col-span-7 rounded-[28px] bg-[#111214] text-white p-7 shadow-[0_28px_70px_rgba(17,18,20,0.16)]">
              <div className="flex items-center justify-between gap-4 pb-5 mb-5 border-b border-white/10">
                <div>
                  <div className="font-mono text-[11px] text-[#38BDF8] mb-1">
                    {activeModule.routeLabel}
                  </div>
                  <h3 className="font-['Sora',sans-serif] text-2xl font-semibold">
                    {activeModule.title}
                  </h3>
                </div>
                <Link
                  href={activeModule.href}
                  className="inline-flex items-center gap-2 px-4 py-2 rounded-full bg-[#D9FF5B] hover:bg-[#CEFF38] text-[#111214] text-[11px] font-bold uppercase tracking-wider transition-colors shrink-0"
                >
                  <span>Open Module</span>
                  <ArrowUpRight size={14} />
                </Link>
              </div>

              <p className="text-[14px] text-white/75 leading-relaxed mb-5">
                {activeModule.desc}
              </p>

              <ModuleStagePreview id={activeModule.id} />

              <div className="grid grid-cols-3 gap-4 mt-6 pt-5 border-t border-white/10">
                {activeModule.highlights.map((item) => (
                  <div key={item} className="text-[12px] text-white/80 flex items-start gap-2">
                    <span className="w-1.5 h-1.5 rounded-full bg-[#D9FF5B] mt-1.5 shrink-0" />
                    <span>{item}</span>
                  </div>
                ))}
              </div>
            </div>
          </div>
        )}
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
      <PricingSection />
      <FinalCtaAndFooter />
    </div>
  );
}
