"use client";

import React, { useState, Suspense } from "react";
import { Lock, ArrowRight, CheckCircle2 } from "lucide-react";
import { useSearchParams, useRouter } from "next/navigation";
import Link from "next/link";
import { motion } from "framer-motion";
import { getApiUrl } from "@/lib/api";
import { AuthLayout } from "@/components/AuthLayout";

function ResetPasswordContent() {
  const searchParams = useSearchParams();
  const router = useRouter();
  const token = searchParams?.get("token") || "";

  const [password, setPassword] = useState("");
  const [confirm, setConfirm] = useState("");
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState("");
  const [done, setDone] = useState(false);

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setError("");
    if (!token) {
      setError("Reset token is missing from the link.");
      return;
    }
    if (password.length < 8) {
      setError("Password must be at least 8 characters.");
      return;
    }
    if (password !== confirm) {
      setError("Passwords do not match.");
      return;
    }
    setLoading(true);
    try {
      const res = await fetch(getApiUrl("/api/auth/reset-password"), {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ token, new_password: password }),
      });
      const data = await res.json();
      if (res.ok) {
        setDone(true);
        setTimeout(() => router.push("/login"), 2000);
      } else {
        setError(data.detail || "Invalid or expired reset link.");
      }
    } catch {
      setError("Network error. Please try again.");
    } finally {
      setLoading(false);
    }
  };

  return (
    <AuthLayout mode="login">
      <motion.div
        initial={{ opacity: 0, y: 12 }}
        animate={{ opacity: 1, y: 0 }}
        transition={{ duration: 0.3, ease: "easeOut" }}
        className="w-full max-w-[430px] bg-white rounded-2xl p-6 sm:p-9 shadow-[0_20px_50px_rgba(17,18,20,0.06)] border border-slate-200/80 text-left font-['Manrope',sans-serif]"
      >
        <div className="mb-6">
          <h1 className="text-[24px] font-bold tracking-tight text-[#111214]">Set new password</h1>
          <p className="text-[13.5px] text-slate-500 mt-1">
            Choose a strong password (minimum 8 characters).
          </p>
        </div>

        {error && (
          <div className="bg-rose-50 border border-rose-200 text-rose-700 px-3.5 py-2.5 rounded-xl mb-5 text-xs sm:text-sm">
            {error}
          </div>
        )}

        {done ? (
          <div className="bg-emerald-50 border border-emerald-200 text-emerald-800 p-4 rounded-xl text-sm flex items-start gap-2.5">
            <CheckCircle2 size={18} className="text-emerald-600 shrink-0 mt-0.5" />
            <span>Password reset successfully! Redirecting to sign in...</span>
          </div>
        ) : (
          <form onSubmit={handleSubmit} className="space-y-3.5">
            <div className="relative rounded-xl border border-slate-200 bg-[#F8FAFC] focus-within:bg-white focus-within:border-[#111214] focus-within:ring-2 focus-within:ring-[#111214]/10 transition-all">
              <Lock size={17} className="absolute left-3.5 top-1/2 -translate-y-1/2 text-slate-400 pointer-events-none" />
              <input
                type="password"
                value={password}
                onChange={(e) => setPassword(e.target.value)}
                placeholder="New password (min 8 chars)"
                required
                className="w-full pl-11 pr-4 py-3 text-base sm:text-sm text-[#111214] placeholder:text-slate-400 bg-transparent rounded-xl outline-none"
              />
            </div>

            <div className="relative rounded-xl border border-slate-200 bg-[#F8FAFC] focus-within:bg-white focus-within:border-[#111214] focus-within:ring-2 focus-within:ring-[#111214]/10 transition-all">
              <Lock size={17} className="absolute left-3.5 top-1/2 -translate-y-1/2 text-slate-400 pointer-events-none" />
              <input
                type="password"
                value={confirm}
                onChange={(e) => setConfirm(e.target.value)}
                placeholder="Confirm new password"
                required
                className="w-full pl-11 pr-4 py-3 text-base sm:text-sm text-[#111214] placeholder:text-slate-400 bg-transparent rounded-xl outline-none"
              />
            </div>

            <button
              type="submit"
              disabled={loading}
              className="w-full py-3.5 px-6 rounded-full bg-[#111214] hover:bg-slate-800 text-white font-semibold text-sm transition-all disabled:opacity-50 flex items-center justify-center gap-2 cursor-pointer"
            >
              {loading ? "Updating..." : "Update password"}
              {!loading && <ArrowRight size={15} />}
            </button>
          </form>
        )}

        <div className="mt-6 text-center text-xs sm:text-sm text-slate-500">
          <Link href="/login" className="text-[#111214] hover:underline font-semibold">
            Back to sign in
          </Link>
        </div>
      </motion.div>
    </AuthLayout>
  );
}

export default function ResetPasswordPage() {
  return (
    <Suspense fallback={<div className="min-h-screen bg-[#F8FAFC]" />}>
      <ResetPasswordContent />
    </Suspense>
  );
}
