"use client";

import React from "react";
import Link from "next/link";
import { ArrowLeft, Sparkles, Star, Zap } from "lucide-react";

interface AuthLayoutProps {
  children: React.ReactNode;
  mode: "login" | "register";
}

/**
 * Shared sky-blue & lime-green authentication shell matching the BREXAL landing page.
 */
export function AuthLayout({ children, mode }: AuthLayoutProps) {
  return (
    <div className="min-h-screen bg-white p-2 sm:p-4 lg:p-5 flex flex-col font-sans antialiased">
      <div
        className="relative flex-1 rounded-[26px] sm:rounded-[34px] overflow-hidden flex flex-col justify-between shadow-[0_24px_64px_rgba(0,102,192,0.18)]"
        style={{
          background:
            "linear-gradient(180deg, #005FB8 0%, #0D80D8 42%, #2E9DF0 72%, #8FD2FB 94%, #CBEAFC 100%)",
        }}
      >
        {/* Atmospheric Sky Glow & Cloud Layers */}
        <div className="pointer-events-none select-none absolute inset-0 overflow-hidden">
          <div
            className="absolute -top-32 left-1/2 -translate-x-1/2 w-[820px] h-[380px] rounded-full opacity-30 blur-3xl"
            style={{ background: "radial-gradient(circle, #5CC3FF 0%, transparent 70%)" }}
          />
          <div className="absolute -bottom-16 -left-20 w-[420px] h-[220px] rounded-full bg-white/65 blur-2xl" />
          <div className="absolute -bottom-12 left-[18%] w-[380px] h-[190px] rounded-full bg-white/80 blur-2xl" />
          <div className="absolute -bottom-14 right-[15%] w-[420px] h-[210px] rounded-full bg-white/75 blur-2xl" />
          <div className="absolute -bottom-16 -right-16 w-[400px] h-[220px] rounded-full bg-white/65 blur-2xl" />
          <div className="absolute bottom-0 inset-x-0 h-24 bg-gradient-to-t from-white/70 via-white/20 to-transparent" />
        </div>

        {/* Top Bar */}
        <header className="relative z-20 max-w-[1200px] w-full mx-auto px-5 sm:px-8 pt-5 sm:pt-6 pb-2 flex items-center justify-between">
          <Link href="/" className="flex items-center gap-2.5 group shrink-0">
            <div className="w-8 h-8 rounded-lg bg-white/15 backdrop-blur-md border border-white/25 flex items-center justify-center">
              <span className="font-mono font-bold text-sm text-[#D9FF5B]">//</span>
            </div>
            <span className="font-['Sora',sans-serif] font-bold text-[17px] tracking-tight text-white">
              BREXAL
            </span>
          </Link>

          <div className="flex items-center gap-3">
            <Link
              href="/"
              className="inline-flex items-center gap-1.5 px-4 py-2 rounded-full bg-white/15 hover:bg-white/25 border border-white/20 backdrop-blur-md text-white text-[11.5px] font-semibold tracking-[0.06em] uppercase transition-all"
            >
              <ArrowLeft size={13} />
              <span>Home</span>
            </Link>
            <Link
              href={mode === "login" ? "/register" : "/login"}
              className="hidden sm:inline-flex px-4 py-2 rounded-full bg-[#D9FF5B] hover:bg-[#CEFF38] text-[#111214] text-[11.5px] font-bold tracking-[0.08em] uppercase transition-all shadow-sm"
            >
              {mode === "login" ? "Get Started" : "Sign In"}
            </Link>
          </div>
        </header>

        {/* Main Content */}
        <main className="relative z-20 max-w-[1100px] w-full mx-auto px-4 sm:px-8 py-8 sm:py-10 grid grid-cols-1 lg:grid-cols-12 gap-8 lg:gap-12 items-center">
          {/* Left Side: BREXAL Highlights (Desktop) */}
          <div className="hidden lg:flex lg:col-span-5 flex-col text-white space-y-6">
            <div className="inline-flex items-center gap-2 px-3 py-1 rounded-full bg-white/15 backdrop-blur-md border border-white/20 w-fit text-[11px] font-semibold tracking-[0.12em] uppercase">
              <Sparkles size={12} className="text-[#D9FF5B]" />
              <span>AI Observability Platform</span>
            </div>

            <h2 className="font-['Sora',sans-serif] text-[36px] font-semibold tracking-[-0.03em] leading-[1.12]">
              {mode === "login"
                ? "Welcome back to your command center."
                : "Monitor, debug & heal your apps in 60s."}
            </h2>

            <p className="text-[14.5px] text-white/85 leading-relaxed">
              Unify live server telemetry, sprint bug tracking, and AI-powered root-cause analysis in one fast workspace.
            </p>

            {/* Mini Bento Stat Cards */}
            <div className="grid grid-cols-2 gap-3 pt-2">
              <div className="rounded-2xl bg-[#111214] text-white p-4 shadow-lg">
                <div className="flex items-center justify-between mb-2">
                  <span className="text-[10.5px] text-white/60 uppercase tracking-wider font-semibold">
                    AI Copilot
                  </span>
                  <span className="w-5 h-5 rounded-full bg-[#D9FF5B] text-[#111214] flex items-center justify-center">
                    <Zap size={11} />
                  </span>
                </div>
                <div className="font-['Sora',sans-serif] text-2xl font-bold text-[#D9FF5B]">&lt; 90s</div>
                <div className="text-[11px] text-white/70 mt-0.5">Root-cause detection</div>
              </div>

              <div className="rounded-2xl bg-white/95 text-[#111214] p-4 shadow-lg">
                <div className="text-[10.5px] text-slate-500 uppercase tracking-wider font-semibold mb-2">
                  Uptime SLA
                </div>
                <div className="font-['Sora',sans-serif] text-2xl font-bold text-[#111214]">99.98%</div>
                <div className="text-[11px] text-slate-500 mt-0.5">24/7 health monitoring</div>
              </div>
            </div>

            <div className="flex items-center gap-2 pt-1 text-[12px] text-white/90">
              <div className="flex items-center gap-0.5 text-amber-300">
                {Array.from({ length: 5 }).map((_, i) => (
                  <Star key={i} size={13} fill="currentColor" strokeWidth={0} />
                ))}
              </div>
              <span>Rated 4.9/5 by 4,900+ engineering teams</span>
            </div>
          </div>

          {/* Right Side: Auth Form Card */}
          <div className="lg:col-span-7 flex justify-center lg:justify-end">
            {children}
          </div>
        </main>

        {/* Subtle Footer */}
        <footer className="relative z-20 max-w-[1200px] w-full mx-auto px-5 sm:px-8 pb-5 pt-2 text-center sm:text-left text-[11.5px] text-[#111214]/70 font-medium">
          &copy; {new Date().getFullYear()} BREXAL · Intelligent App Monitoring &amp; Maintenance
        </footer>
      </div>
    </div>
  );
}
