"use client";

import React, { useEffect, useState, Suspense } from "react";
import { CheckCircle2, AlertCircle } from "lucide-react";
import { useSearchParams } from "next/navigation";
import Link from "next/link";
import { getApiUrl } from "@/lib/api";
import { AuthLayout } from "@/components/AuthLayout";

function VerifyEmailContent() {
  const searchParams = useSearchParams();
  const token = searchParams?.get("token") || "";
  const [status, setStatus] = useState<"loading" | "ok" | "error">("loading");
  const [message, setMessage] = useState("Verifying your email...");

  useEffect(() => {
    if (!token) {
      setStatus("error");
      setMessage("Verification token is missing.");
      return;
    }
    fetch(getApiUrl(`/api/auth/verify-email?token=${encodeURIComponent(token)}`))
      .then(async (res) => {
        const d = await res.json().catch(() => ({}));
        if (res.ok) {
          setStatus("ok");
          setMessage(d.message || "Email verified successfully!");
        } else {
          setStatus("error");
          setMessage(d.detail || "Invalid or expired verification link.");
        }
      })
      .catch(() => {
        setStatus("error");
        setMessage("Network error while verifying email.");
      });
  }, [token]);

  return (
    <AuthLayout mode="login">
      <div className="w-full max-w-[430px] bg-white rounded-2xl p-8 shadow-[0_20px_50px_rgba(17,18,20,0.06)] border border-slate-200/80 text-center space-y-4">
        {status === "ok" ? (
          <CheckCircle2 size={36} className="text-emerald-600 mx-auto" />
        ) : status === "error" ? (
          <AlertCircle size={36} className="text-rose-500 mx-auto" />
        ) : (
          <div className="w-7 h-7 border-2 border-slate-200 border-t-[#111214] rounded-full animate-spin mx-auto" />
        )}
        <h1 className="text-xl font-bold text-[#111214]">
          {status === "ok" ? "Email verified" : status === "error" ? "Verification failed" : "Verifying..."}
        </h1>
        <p className="text-sm text-slate-500">{message}</p>
        <div className="pt-2">
          <Link
            href="/onboarding"
            className="inline-flex px-6 py-2.5 rounded-full bg-[#111214] text-white text-sm font-semibold hover:bg-slate-800"
          >
            Continue to BREXAL
          </Link>
        </div>
      </div>
    </AuthLayout>
  );
}

export default function VerifyEmailPage() {
  return (
    <Suspense fallback={<div className="min-h-screen bg-[#F8FAFC]" />}>
      <VerifyEmailContent />
    </Suspense>
  );
}
