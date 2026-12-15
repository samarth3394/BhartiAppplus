"use client";

import React from "react";
import Link from "next/link";
import { ArrowLeft } from "lucide-react";

interface AuthLayoutProps {
  children: React.ReactNode;
  mode: "login" | "register";
}

/**
 * Shared minimal white & charcoal authentication shell matching the BREXAL landing page.
 */
export function AuthLayout({ children, mode }: AuthLayoutProps) {
  return (
    <div className="min-h-screen bg-white text-[#111214] flex flex-col justify-between font-['Manrope',sans-serif] antialiased">
      {/* Top Bar */}
      <header className="border-b border-slate-100 bg-white/90 backdrop-blur-md">
        <div className="max-w-[1120px] mx-auto px-4 sm:px-8 h-16 flex items-center justify-between">
          <Link href="/" className="shrink-0">
            <span className="font-['Manrope',sans-serif] font-extrabold text-[19px] tracking-tight text-[#111214]">
              BREXAL
            </span>
          </Link>

          <div className="flex items-center gap-3">
            <Link
              href="/"
              className="inline-flex items-center gap-1.5 px-3.5 py-2 rounded-full border border-slate-200 hover:border-slate-300 text-slate-700 text-xs font-semibold transition-colors"
            >
              <ArrowLeft size={13} />
              <span>Home</span>
            </Link>
            <Link
              href={mode === "login" ? "/register" : "/login"}
              className="hidden sm:inline-flex px-4 py-2 rounded-full bg-[#111214] hover:bg-slate-800 text-white text-xs font-semibold transition-colors"
            >
              {mode === "login" ? "Start free" : "Sign in"}
            </Link>
          </div>
        </div>
      </header>

      {/* Main Content */}
      <main className="flex-1 flex items-center">
        <div className="max-w-[1060px] w-full mx-auto px-4 sm:px-8 py-8 sm:py-12 grid grid-cols-1 lg:grid-cols-12 gap-10 items-center">
          {/* Left Side: Clean Intro & Seamless 3D Companions (Desktop) */}
          <div className="hidden lg:flex lg:col-span-5 flex-col space-y-5 text-left">
            <h2 className="font-['Manrope',sans-serif] text-[34px] font-bold tracking-[-0.03em] leading-[1.12] text-[#111214]">
              {mode === "login"
                ? "Welcome back to your workspace."
                : "Monitor, debug & heal your apps in 60s."}
            </h2>

            <p className="text-[15px] text-slate-500 leading-relaxed">
              Unify live server telemetry, 5-minute uptime checks, bug tracking, and AI root-cause analysis in one clean workspace.
            </p>

            <div className="pt-2 max-w-[340px]">
              <img
                src="/brexal-ai-companions.jpg"
                alt="BREXAL AI Copilot Companions"
                className="w-full h-auto object-contain mix-blend-multiply"
              />
            </div>

            <div className="grid grid-cols-2 gap-3 pt-1">
              <div className="rounded-2xl bg-[#F8FAFC] border border-slate-200/70 px-4 py-3">
                <div className="text-sm font-bold text-[#111214]">&lt; 90s RCA</div>
                <div className="text-[11.5px] text-slate-500">Gemini AI Copilot</div>
              </div>
              <div className="rounded-2xl bg-[#F8FAFC] border border-slate-200/70 px-4 py-3">
                <div className="text-sm font-bold text-[#111214]">99.98% SLA</div>
                <div className="text-[11.5px] text-slate-500">5-min uptime checks</div>
              </div>
            </div>
          </div>

          {/* Right Side: Auth Form Card */}
          <div className="lg:col-span-7 flex justify-center lg:justify-end">
            {children}
          </div>
        </div>
      </main>

      {/* Subtle Footer */}
      <footer className="border-t border-slate-100 py-5 px-4 sm:px-8 text-center text-xs text-slate-400">
        &copy; {new Date().getFullYear()} BREXAL · App Monitoring &amp; Self-Healing
      </footer>
    </div>
  );
}
