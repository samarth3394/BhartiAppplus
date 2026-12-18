"use client";

import { useEffect, useState } from "react";
import { useRouter } from "next/navigation";
import { LogOut } from "lucide-react";
import Step1SetupWizard from "@/components/Step1SetupWizard";
import { getApiUrl } from "@/lib/api";

export default function OnboardingPage() {
  const router = useRouter();
  const [loading, setLoading] = useState(true);
  const [workspaces, setWorkspaces] = useState<Array<{ id: string; name: string }>>([]);

  useEffect(() => {
    const checkStatus = async () => {
      try {
        const res = await fetch(getApiUrl("/api/dashboard/stats"), { credentials: "include" });
        if (res.status === 401) {
          router.replace("/login");
          return;
        }
        if (res.ok) {
          const data = await res.json();
          if (data.has_app) {
            router.replace("/dashboard");
            return;
          }
          setWorkspaces(data.workspaces || []);
        }
      } catch {
        // Stay on onboarding if offline
      } finally {
        setLoading(false);
      }
    };
    checkStatus();
  }, [router]);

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
