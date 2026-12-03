"use client";

import React, { useState, Suspense } from "react";
import { Mail, Lock, Eye, EyeOff, User, ArrowUpRight } from "lucide-react";
import { useRouter, useSearchParams } from "next/navigation";
import Link from "next/link";
import { motion } from "framer-motion";
import { getApiUrl } from "@/lib/api";
import { AuthLayout } from "@/components/AuthLayout";

function RegisterContent() {
  const searchParams = useSearchParams();
  const [email, setEmail] = useState(() => searchParams?.get("email") || "");
  const [password, setPassword] = useState("");
  const [fullName, setFullName] = useState("");
  const [error, setError] = useState("");
  const [loading, setLoading] = useState(false);
  const [showPassword, setShowPassword] = useState(false);
  const router = useRouter();

  const handleRegister = async (e: React.FormEvent) => {
    e.preventDefault();
    setError("");
    setLoading(true);

    try {
      const res = await fetch(getApiUrl("/api/auth/register"), {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        credentials: "include",
        body: JSON.stringify({ email, password, full_name: fullName }),
      });

      const data = await res.json();

      if (res.ok) {
        router.push("/dashboard");
      } else {
        setError(data.error || data.detail || "Registration failed. Please verify your details.");
      }
    } catch {
      setError("Network error. Please try again.");
    } finally {
      setLoading(false);
    }
  };

  return (
    <AuthLayout mode="register">
      <motion.div
        initial={{ opacity: 0, y: 16 }}
        animate={{ opacity: 1, y: 0 }}
        transition={{ duration: 0.35, ease: "easeOut" }}
        className="w-full max-w-[430px] bg-white rounded-[22px] sm:rounded-[26px] p-5 sm:p-9 shadow-[0_28px_70px_rgba(0,40,90,0.24)] border border-white/80 text-left"
      >
        {/* Header */}
        <div className="mb-6">
          <div className="inline-flex items-center gap-1.5 text-[10.5px] font-bold tracking-[0.16em] uppercase text-[#0D80D8] mb-2">
            <span className="w-1.5 h-1.5 rounded-full bg-[#0D80D8]" />
            <span>Start Free</span>
          </div>
          <h1 className="text-[26px] font-semibold tracking-tight text-[#111214] font-['Sora',sans-serif]">
            Create an account
          </h1>
          <p className="text-[13px] text-slate-500 mt-1">
            Connect your first app in 60 seconds with zero code changes.
          </p>
        </div>

        {error && (
          <div className="bg-rose-50 border border-rose-200 text-rose-700 px-3.5 py-2.5 rounded-xl mb-5 text-xs sm:text-sm flex items-center gap-2.5">
            <div className="w-1.5 h-1.5 bg-rose-500 rounded-full shrink-0" />
            <span>{error}</span>
          </div>
        )}

        {/* Form Inputs */}
        <form onSubmit={handleRegister} className="space-y-3.5">
          {/* Full Name Input */}
          <div className="relative rounded-xl border border-slate-200 bg-slate-50/50 focus-within:bg-white focus-within:border-[#0D80D8] focus-within:ring-2 focus-within:ring-[#0D80D8]/15 transition-all">
            <User size={17} className="absolute left-3.5 top-1/2 -translate-y-1/2 text-slate-400 pointer-events-none" />
            <input
              type="text"
              value={fullName}
              onChange={(e) => setFullName(e.target.value)}
              placeholder="Full Name"
              required
              className="w-full pl-11 pr-4 py-3 text-base sm:text-sm text-[#111214] placeholder:text-slate-400 bg-transparent rounded-xl outline-none font-normal"
            />
          </div>

          {/* Email Input */}
          <div className="relative rounded-xl border border-slate-200 bg-slate-50/50 focus-within:bg-white focus-within:border-[#0D80D8] focus-within:ring-2 focus-within:ring-[#0D80D8]/15 transition-all">
            <Mail size={17} className="absolute left-3.5 top-1/2 -translate-y-1/2 text-slate-400 pointer-events-none" />
            <input
              type="email"
              value={email}
              onChange={(e) => setEmail(e.target.value)}
              placeholder="Work email"
              required
              className="w-full pl-11 pr-4 py-3 text-base sm:text-sm text-[#111214] placeholder:text-slate-400 bg-transparent rounded-xl outline-none font-normal"
            />
          </div>

          {/* Password Input */}
          <div className="relative rounded-xl border border-slate-200 bg-slate-50/50 focus-within:bg-white focus-within:border-[#0D80D8] focus-within:ring-2 focus-within:ring-[#0D80D8]/15 transition-all">
            <Lock size={17} className="absolute left-3.5 top-1/2 -translate-y-1/2 text-slate-400 pointer-events-none" />
            <input
              type={showPassword ? "text" : "password"}
              value={password}
              onChange={(e) => setPassword(e.target.value)}
              placeholder="Password (min 8 characters)"
              required
              className="w-full pl-11 pr-11 py-3 text-base sm:text-sm text-[#111214] placeholder:text-slate-400 bg-transparent rounded-xl outline-none font-normal"
            />
            <button
              type="button"
              onClick={() => setShowPassword(!showPassword)}
              className="absolute right-3.5 top-1/2 -translate-y-1/2 text-slate-400 hover:text-slate-600 transition-colors focus:outline-none cursor-pointer"
              aria-label={showPassword ? "Hide password" : "Show password"}
            >
              {showPassword ? <EyeOff size={17} /> : <Eye size={17} />}
            </button>
          </div>

          {/* Primary Lime CTA */}
          <button
            type="submit"
            disabled={loading}
            className="w-full py-2.5 pl-6 pr-2.5 mt-2 rounded-full bg-[#D9FF5B] hover:bg-[#CEFF38] text-[#111214] font-bold text-xs tracking-[0.08em] uppercase transition-all shadow-[0_8px_22px_rgba(217,255,91,0.35)] active:scale-[0.99] disabled:opacity-50 flex items-center justify-between cursor-pointer"
          >
            <span className="flex-1 text-center pl-4">
              {loading ? "Creating account..." : "Create Account"}
            </span>
            <span className="w-8 h-8 rounded-full bg-[#111214] text-white flex items-center justify-center shrink-0">
              {loading ? (
                <div className="w-4 h-4 border-2 border-white/30 border-t-white rounded-full animate-spin" />
              ) : (
                <ArrowUpRight size={15} />
              )}
            </span>
          </button>
        </form>

        {/* Divider */}
        <div className="relative my-6 text-center">
          <div className="absolute inset-0 flex items-center">
            <div className="w-full border-t border-slate-200" />
          </div>
          <div className="relative flex justify-center text-xs">
            <span className="bg-white px-3 text-slate-400 font-medium">or continue with</span>
          </div>
        </div>

        {/* Social Buttons (Google + GitHub) */}
        <div className="grid grid-cols-2 gap-3">
          <button
            type="button"
            onClick={() => router.push("/dashboard")}
            className="flex items-center justify-center gap-2 py-2.5 px-3 rounded-xl border border-slate-200 hover:border-slate-300 bg-white hover:bg-slate-50 transition-all text-xs font-semibold text-slate-700 cursor-pointer"
          >
            <svg className="w-4 h-4 shrink-0" viewBox="0 0 24 24">
              <path fill="#4285F4" d="M22.56 12.25c0-.78-.07-1.53-.2-2.25H12v4.26h5.92c-.26 1.37-1.04 2.53-2.21 3.31v2.77h3.57c2.08-1.92 3.28-4.74 3.28-8.09z" />
              <path fill="#34A853" d="M12 23c2.97 0 5.46-.98 7.28-2.66l-3.57-2.77c-.98.66-2.23 1.06-3.71 1.06-2.86 0-5.29-1.93-6.16-4.53H2.18v2.84C3.99 20.53 7.7 23 12 23z" />
              <path fill="#FBBC05" d="M5.84 14.09c-.22-.66-.35-1.36-.35-2.09s.13-1.43.35-2.09V7.06H2.18C1.43 8.55 1 10.22 1 12s.43 3.45 1.18 4.94l2.85-2.22.81-.63z" />
              <path fill="#EA4335" d="M12 5.38c1.62 0 3.06.56 4.21 1.64l3.15-3.15C17.45 2.09 14.97 1 12 1 7.7 1 3.99 3.47 2.18 7.06l3.66 2.84c.87-2.6 3.3-4.52 6.16-4.52z" />
            </svg>
            <span>Google</span>
          </button>

          <button
            type="button"
            onClick={() => router.push("/dashboard")}
            className="flex items-center justify-center gap-2 py-2.5 px-3 rounded-xl border border-slate-200 hover:border-slate-300 bg-white hover:bg-slate-50 transition-all text-xs font-semibold text-slate-700 cursor-pointer"
          >
            <svg className="w-4 h-4 shrink-0" viewBox="0 0 24 24" fill="currentColor">
              <path d="M12 0c-6.626 0-12 5.373-12 12 0 5.302 3.438 9.8 8.207 11.387.599.111.793-.261.793-.577v-2.234c-3.338.726-4.033-1.416-4.033-1.416-.546-1.387-1.333-1.756-1.333-1.756-1.089-.745.083-.729.083-.729 1.205.084 1.839 1.237 1.839 1.237 1.07 1.834 2.807 1.304 3.492.997.107-.775.418-1.305.762-1.604-2.665-.305-5.467-1.334-5.467-5.931 0-1.311.469-2.381 1.236-3.221-.124-.303-.535-1.524.117-3.176 0 0 1.008-.322 3.301 1.23.957-.266 1.983-.399 3.003-.404 1.02.005 2.047.138 3.006.404 2.291-1.552 3.297-1.23 3.297-1.23.653 1.653.242 2.874.118 3.176.77.84 1.235 1.911 1.235 3.221 0 4.609-2.807 5.624-5.479 5.921.43.372.823 1.102.823 2.222v3.293c0 .319.192.694.801.576 4.765-1.589 8.199-6.086 8.199-11.386 0-6.627-5.373-12-12-12z"/>
            </svg>
            <span>GitHub</span>
          </button>
        </div>

        {/* Footer Link */}
        <div className="mt-6 text-center text-xs sm:text-sm text-slate-500">
          Already have an account?{" "}
          <Link
            href="/login"
            className="text-[#0D80D8] hover:text-[#005FB8] font-semibold transition-colors"
          >
            Sign In
          </Link>
        </div>
      </motion.div>
    </AuthLayout>
  );
}

export default function Register() {
  return (
    <Suspense fallback={<div className="min-h-screen bg-white" />}>
      <RegisterContent />
    </Suspense>
  );
}
