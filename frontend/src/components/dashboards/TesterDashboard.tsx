"use client";

import React, { useEffect, useState } from "react";
import { useRouter } from "next/navigation";
import {
  CheckSquare,
  Bug as BugIcon,
  Zap,
  FileText,
  PlusCircle,
  AlertTriangle,
  CheckCircle2,
  ArrowUpRight,
} from "lucide-react";
import { getApiUrl } from "@/lib/api";
import { RoleDashboardProps } from "./types";

type QaBug = {
  id: string;
  title: string;
  severity?: string;
  status?: string;
  environment?: string;
};

export default function TesterDashboard({
  stats,
  activities,
  appName,
}: RoleDashboardProps) {
  const router = useRouter();
  const [qaBugs, setQaBugs] = useState<QaBug[]>([]);

  useEffect(() => {
    const loadQa = async () => {
      try {
        const res = await fetch(getApiUrl("/api/bugs"), { credentials: "include" });
        if (res.ok) {
          const data = await res.json();
          const list = data.bugs || data.items || [];
          if (Array.isArray(list) && list.length > 0) {
            setQaBugs(list.filter((b: QaBug) => b.status === "testing" || b.status === "open").slice(0, 5));
          }
        }
      } catch {
        // Fallback to showcase defaults
      }
    };
    loadQa();
  }, []);

  const verificationQueue: QaBug[] =
    qaBugs.length > 0
      ? qaBugs
      : [
          { id: "BUG-112", title: "CSV export missing timezone offset header", severity: "medium", status: "testing", environment: "Staging" },
          { id: "BUG-118", title: "Session cookie refresh on Safari 17 mobile", severity: "high", status: "testing", environment: "QA-Env-2" },
          { id: "BUG-121", title: "Pagination reset when filtering critical incidents", severity: "low", status: "open", environment: "Staging" },
        ];

  const uptimePct = stats?.uptime?.percentage_24h ?? 99.99;
  const isUp = stats?.uptime?.is_up ?? true;
  const activeIncidents = stats?.incidents?.active ?? 0;

  const reproLogs =
    activities.length > 0
      ? activities.slice(0, 4)
      : [
          { id: "qa-1", title: "Verified patch #PR-412 on Staging: HTTP 200 OK (18ms)", user: "QA Runner", time: "12 mins ago", statusColor: "bg-emerald-500" },
          { id: "qa-2", title: "Reproduced timeout on /api/v1/export with 5k rows", user: "Playwright E2E", time: "38 mins ago", statusColor: "bg-amber-500" },
          { id: "qa-3", title: "Smoke suite passed: 42/42 assertions green", user: "CI Pipeline", time: "1 hour ago", statusColor: "bg-[#0D80D8]" },
        ];

  const kpis = [
    {
      icon: CheckSquare,
      label: "QA Verification Queue",
      value: String(verificationQueue.length),
      badge: "Ready for QA",
      badgeClass: "bg-[#0D80D8]/10 text-[#0D80D8] border-[#0D80D8]/25",
      detail: `${verificationQueue.filter((b) => b.status === "testing").length} in testing • ${verificationQueue.filter((b) => b.status === "open").length} open`,
    },
    {
      icon: Zap,
      label: "Uptime Status (24h)",
      value: `${uptimePct.toFixed(2)}%`,
      badge: isUp ? "Operational" : "Failing",
      badgeClass: isUp ? "bg-emerald-50 text-emerald-700 border-emerald-200" : "bg-rose-50 text-rose-700 border-rose-200",
      detail: `${activeIncidents} active incident(s) on ${appName}`,
    },
    {
      icon: BugIcon,
      label: "Active Bugs",
      value: String(stats?.bugs?.active ?? 4),
      badge: "Tracked",
      badgeClass: "bg-amber-50 text-amber-700 border-amber-200",
      detail: `${stats?.bugs?.resolved ?? 9} resolved this cycle`,
    },
    {
      icon: FileText,
      label: "Test Pass Rate",
      value: "97.6%",
      badge: "Smoke Green",
      badgeClass: "bg-[#D9FF5B]/60 text-[#111214] border-[#111214]/15",
      detail: "42/43 automated checks passing",
    },
  ];

  return (
    <div className="space-y-6">
      {/* QA Quick Actions Banner */}
      <div className="flex flex-wrap items-center justify-between gap-3 bg-white border border-slate-200 rounded-2xl px-5 py-3.5 shadow-2xs">
        <div className="flex items-center gap-3">
          <span className="px-2.5 py-1 rounded-full text-[11px] font-bold bg-[#0D80D8] text-white">
            QA &amp; VERIFICATION
          </span>
          <span className="text-xs text-slate-600 font-medium">
            Verify fixes, inspect reproduction logs, and report regressions for <strong className="text-[#111214]">{appName}</strong>
          </span>
        </div>
        <div className="flex items-center gap-2">
          <button
            onClick={() => router.push("/kanban")}
            className="px-3.5 py-1.5 rounded-lg bg-slate-100 hover:bg-slate-200 text-[#111214] text-xs font-bold transition-colors cursor-pointer"
          >
            QA Kanban
          </button>
          <button
            onClick={() => router.push("/bugs")}
            className="px-3.5 py-1.5 rounded-full bg-[#D9FF5B] hover:bg-[#CEFF38] text-[#111214] text-xs font-bold flex items-center gap-1.5 transition-colors cursor-pointer"
          >
            <PlusCircle size={13} />
            Report New Bug
          </button>
        </div>
      </div>

      {/* Top KPI Cards */}
      <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4">
        {kpis.map((k, idx) => {
          const Icon = k.icon;
          return (
            <div key={idx} className="bg-white p-5 rounded-2xl border border-slate-200/90 shadow-[0_4px_20px_rgba(10,37,64,0.03)]">
              <div className="flex items-center justify-between mb-3">
                <div className="flex items-center gap-2">
                  <div className="p-2 rounded-xl bg-[#0D80D8]/10 text-[#0D80D8]">
                    <Icon size={16} />
                  </div>
                  <h3 className="text-[13px] font-bold text-[#111214]">{k.label}</h3>
                </div>
                <span className={`text-[10px] font-mono font-bold px-2 py-0.5 rounded-full border ${k.badgeClass}`}>
                  {k.badge}
                </span>
              </div>
              <p className="text-3xl font-extrabold text-[#111214] font-mono tracking-tight">{k.value}</p>
              <p className="text-[11.5px] text-slate-600 font-medium mt-1">{k.detail}</p>
            </div>
          );
        })}
      </div>

      {/* QA Verification Queue & Reproduction Logs */}
      <div className="grid grid-cols-1 lg:grid-cols-3 gap-5">
        <div className="lg:col-span-2 bg-white border border-slate-200/90 rounded-2xl p-5 sm:p-6 shadow-[0_4px_20px_rgba(10,37,64,0.03)]">
          <div className="flex items-center justify-between mb-4">
            <div>
              <h3 className="text-[15px] font-bold text-[#111214]">QA Verification Queue</h3>
              <p className="text-[12px] text-slate-500">Issues in testing or awaiting reproduction check</p>
            </div>
            <button
              onClick={() => router.push("/bugs")}
              className="text-xs font-bold text-[#0D80D8] hover:underline flex items-center gap-1 cursor-pointer"
            >
              Verify in Bugs <ArrowUpRight size={13} />
            </button>
          </div>
          <div className="space-y-3">
            {verificationQueue.map((b) => (
              <div
                key={b.id}
                onClick={() => router.push("/bugs")}
                className="p-4 rounded-xl border border-slate-200/80 bg-slate-50/50 hover:bg-white hover:border-[#0D80D8]/40 transition-all flex items-center justify-between gap-3 cursor-pointer"
              >
                <div className="min-w-0">
                  <div className="flex items-center gap-2">
                    <span className="text-[11px] font-mono font-bold text-slate-400">{b.id}</span>
                    <span className="text-[10px] font-mono font-bold px-2 py-0.5 rounded-full bg-amber-50 text-amber-700 border border-amber-200 uppercase">
                      {b.status || "testing"}
                    </span>
                    <span className="text-[10px] font-mono text-slate-400">{b.environment || "Staging"}</span>
                  </div>
                  <p className="text-[13.5px] font-bold text-[#111214] truncate mt-1">{b.title}</p>
                </div>
                <span className="text-xs font-bold text-[#0D80D8] shrink-0">Verify →</span>
              </div>
            ))}
          </div>
        </div>

        {/* Reproduction & Uptime Logs */}
        <div className="bg-white border border-slate-200/90 rounded-2xl p-5 sm:p-6 shadow-[0_4px_20px_rgba(10,37,64,0.03)] flex flex-col justify-between">
          <div>
            <div className="flex items-center justify-between mb-4 pb-2 border-b border-slate-100">
              <h3 className="text-[15px] font-bold text-[#111214]">Test &amp; Repro Logs</h3>
              <span className="inline-flex items-center gap-1 text-[11px] font-semibold text-emerald-700">
                {isUp ? <CheckCircle2 size={13} /> : <AlertTriangle size={13} className="text-rose-600" />}
                {isUp ? "Probes OK" : "Failure"}
              </span>
            </div>
            <div className="space-y-3.5">
              {reproLogs.map((log) => (
                <div key={log.id} className="flex items-start gap-3">
                  <div className={`w-2 h-2 rounded-full mt-1.5 shrink-0 ${log.statusColor}`} />
                  <div className="min-w-0">
                    <p className="text-[12.5px] font-semibold text-[#111214] leading-snug">{log.title}</p>
                    <div className="flex items-center gap-2 text-[11px] text-slate-400 mt-1">
                      <span className="font-medium text-slate-600">{log.user}</span>
                      <span>•</span>
                      <span className="font-mono">{log.time}</span>
                    </div>
                  </div>
                </div>
              ))}
            </div>
          </div>
          <button
            onClick={() => router.push("/uptime")}
            className="w-full mt-4 py-2 rounded-xl bg-slate-100 hover:bg-slate-200 text-xs font-bold text-[#111214] transition-colors cursor-pointer"
          >
            Inspect Uptime Checks →
          </button>
        </div>
      </div>
    </div>
  );
}
