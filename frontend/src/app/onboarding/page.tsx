"use client";

import { useEffect, useState } from "react";
import { useRouter } from "next/navigation";
import { LogOut } from "lucide-react";
import Step1SetupWizard from "@/components/Step1SetupWizard";
import { getApiUrl } from "@/lib/api";

export default function OnboardingPage() {
  const router = useRouter();
  const [loading, setLoading] = useState(true);
  const [loadError, setLoadError] = useState<string>("");
  const [workspaces, setWorkspaces] = useState<Array<{ id: string; name: string }>>([]);

  const checkStatus = async () => {
    setLoading(true);
    setLoadError("");
    const controller = new AbortController();
    const timer = setTimeout(() => controller.abort(), 12000);
    try {
      const res = await fetch(getApiUrl("/api/dashboard/stats"), {
        credentials: "include",
        signal: controller.signal,
      });
      if (res.status === 401) {
        router.replace("/login");
        return;
      }
      if (!res.ok) {
        setLoadError(`Could not verify workspace status (HTTP ${res.status}). Please retry.`);
        return;
      }
      const data = await res.json();
      if (data.has_app) {
        router.replace("/dashboard");
        return;
      }
      setWorkspaces(data.workspaces || []);
    } catch {
      setLoadError("Unable to reach the server (timeout or offline). Please check connection and retry.");
    } finally {
      clearTimeout(timer);
      setLoading(false);
    }
  };

  useEffect(() => {
    checkStatus();
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  const handleLogout = async () => {
    await fetch(getApiUrl("/api/auth/logout"), {
      method: "POST",
      credentials: "include",
    });
    router.push("/login");
  };

  if (loading) {
    return (
      <div className="min-h-screen bg-[#F8FAFC] flex items-center justify-center font-sans">
        <div className="text-sm font-semibold text-slate-500">Loading setup...</div>
      </div>
    );
  }

  if (loadError) {
    return (
      <div className="min-h-screen bg-[#F8FAFC] flex items-center justify-center font-sans px-4">
        <div className="max-w-md w-full bg-white border border-slate-200 rounded-2xl p-6 text-center space-y-4 shadow-sm">
          <h2 className="text-base font-bold text-[#111214]">Connection issue</h2>
          <p className="text-xs text-slate-600">{loadError}</p>
          <div className="flex items-center justify-center gap-2">
            <button
              type="button"
              onClick={checkStatus}
              className="px-4 py-2 rounded-xl bg-[#111214] text-white text-xs font-bold hover:bg-slate-800 cursor-pointer"
            >
              Retry
            </button>
            <button
              type="button"
              onClick={handleLogout}
              className="px-4 py-2 rounded-xl bg-slate-100 text-slate-700 text-xs font-bold hover:bg-slate-200 cursor-pointer"
            >
              Sign out
            </button>
          </div>
        </div>
      </div>
    );
  }

  return (
    <div className="min-h-screen bg-[#F8FAFC] font-sans">
      <header className="h-16 bg-white border-b border-slate-200 px-6 flex items-center justify-between">
        <span className="text-[17px] font-extrabold tracking-tight text-[#111214]">BREXAL</span>
        <button
          type="button"
          onClick={handleLogout}
          className="inline-flex items-center gap-1.5 text-xs font-semibold text-slate-500 hover:text-[#111214] cursor-pointer"
        >
          <LogOut size={14} />
          Sign out
        </button>
      </header>

      <main className="px-4 py-6">
        <Step1SetupWizard
          initialWorkspaces={workspaces}
          onComplete={() => {
            window.location.href = "/dashboard";
          }}
        />
      </main>
    </div>
  );
}
