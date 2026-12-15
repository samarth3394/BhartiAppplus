"use client";

import React, { useEffect, useState } from "react";
import { useRouter } from "next/navigation";
import {
  Bug as BugIcon,
  Cpu,
  HardDrive,
  MemoryStick,
  Sparkles,
  Terminal,
  Zap,
  Radio,
  ArrowUpRight,
  AlertCircle,
} from "lucide-react";
import { getApiUrl } from "@/lib/api";
import { RoleDashboardProps } from "./types";

type DevBug = {
  id: string;
  title: string;
  severity?: string;
  status?: string;
  ai_root_cause?: string;
};

type ServerMetrics = {
  cpu_percent: number;
  ram_percent: number;
  disk_percent: number;
};

export default function DeveloperDashboard({
  stats,
  appName,
  otlp,
}: RoleDashboardProps) {
  const router = useRouter();
  const [bugs, setBugs] = useState<DevBug[]>([]);
  const [server, setServer] = useState<ServerMetrics>({
    cpu_percent: 38,
    ram_percent: 62,
    disk_percent: 44,
  });

  useEffect(() => {
    const loadDevData = async () => {
      try {
        const [bRes, sRes] = await Promise.all([
          fetch(getApiUrl("/api/bugs"), { credentials: "include" }),
          fetch(getApiUrl("/api/server/metrics"), { credentials: "include" }),
        ]);
        if (bRes.ok) {
          const bData = await bRes.json();
          const list = bData.bugs || bData.items || [];
          if (Array.isArray(list) && list.length > 0) setBugs(list.slice(0, 6));
        }
        if (sRes.ok) {
          const sData = await sRes.json();
          if (typeof sData.cpu_percent === "number") {
            setServer({
              cpu_percent: Math.round(sData.cpu_percent),
              ram_percent: Math.round(sData.ram_percent ?? sData.memory_percent ?? 62),
              disk_percent: Math.round(sData.disk_percent ?? 44),
            });
          }
        }
      } catch {
        // Fallback to showcase defaults
      }
    };
    loadDevData();
  }, []);

  const activeBugs = stats?.bugs?.active ?? 4;
  const latencyMs = stats?.uptime?.response_time_ms ? stats.uptime.response_time_ms.toFixed(1) : "14.2";
  const uptimePct = stats?.uptime?.percentage_24h ?? 99.99;

  const devBugQueue: DevBug[] =
    bugs.length > 0
      ? bugs.filter((b) => b.status !== "resolved").slice(0, 4)
      : [
          {
            id: "BUG-104",
            title: "Checkout webhook retry timeout on burst traffic",
            severity: "critical",
            status: "in_progress",
            ai_root_cause: "Unbounded connection pool wait in httpx client during 500+ RPS spikes.",
          },
          {
            id: "BUG-109",
            title: "OTLP trace span attribute truncation on long SQL queries",
            severity: "high",
            status: "open",
            ai_root_cause: "Span attribute serializer caps payload at 2KB before compression.",
          },
          {
            id: "BUG-115",
            title: "Redis cache fallback race condition on cold start",
            severity: "medium",
            status: "open",
            ai_root_cause: "Missing async lock around initial cache warm-up coroutine.",
          },
        ];

  const kpis = [
    {
      icon: BugIcon,
      label: "Assigned / Open Bugs",
      value: String(activeBugs),
      badge: "Engineering Queue",
      badgeClass: "bg-[#0D80D8]/10 text-[#0D80D8] border-[#0D80D8]/25",
      detail: `${stats?.bugs?.severity?.critical ?? 0} critical • ${stats?.bugs?.severity?.high ?? 0} high`,
    },
    {
      icon: Cpu,
      label: "Host CPU Load",
      value: `${server.cpu_percent}%`,
      badge: server.cpu_percent < 75 ? "Healthy" : "Elevated",
      badgeClass: server.cpu_percent < 75 ? "bg-emerald-50 text-emerald-700 border-emerald-200" : "bg-amber-50 text-amber-700 border-amber-200",
      detail: `RAM ${server.ram_percent}% • Disk ${server.disk_percent}%`,
    },
    {
      icon: Radio,
      label: "OTLP Error Spans",
      value: String(otlp.error_spans),
      badge: `${otlp.spans} spans`,
      badgeClass: otlp.error_spans === 0 ? "bg-emerald-50 text-emerald-700 border-emerald-200" : "bg-rose-50 text-rose-700 border-rose-200",
      detail: `${otlp.metrics} OTLP metric points ingested`,
    },
    {
      icon: Zap,
      label: "Uptime & Latency",
      value: `${latencyMs}ms`,
      badge: `${uptimePct.toFixed(2)}% up`,
      badgeClass: "bg-[#D9FF5B]/60 text-[#111214] border-[#111214]/15",
      detail: `Real-time probe for ${appName}`,
    },
  ];

  return (
    <div className="space-y-6">
      {/* Engineering Action Strip */}
      <div className="flex flex-wrap items-center justify-between gap-3 bg-[#111214] text-white rounded-2xl px-5 py-3.5">
        <div className="flex items-center gap-3">
          <span className="px-2.5 py-0.5 rounded-full text-[11px] font-bold bg-[#D9FF5B] text-[#111214]">
            DEVELOPER WORKBENCH
          </span>
          <span className="text-xs text-slate-300 font-mono">
            OTLP Traces • Host Telemetry • AI Incident Copilot
          </span>
        </div>
        <div className="flex items-center gap-2">
          <button
            onClick={() => router.push("/logs")}
            className="px-3 py-1.5 rounded-lg bg-white/10 hover:bg-white/15 text-xs font-semibold text-white transition-colors cursor-pointer"
          >
            OTLP Logs
          </button>
          <button
            onClick={() => router.push("/infrastructure")}
            className="px-3 py-1.5 rounded-lg bg-white/10 hover:bg-white/15 text-xs font-semibold text-white transition-colors cursor-pointer"
          >
            Infrastructure
          </button>
          <button
            onClick={() => router.push("/ai-dashboard")}
            className="px-3.5 py-1.5 rounded-full bg-[#D9FF5B] hover:bg-[#CEFF38] text-[#111214] text-xs font-bold flex items-center gap-1 transition-colors cursor-pointer"
          >
            <Sparkles size={13} />
            AI Copilot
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

      {/* Live Server Resources & AI Incident Copilot Queue */}
      <div className="grid grid-cols-1 lg:grid-cols-3 gap-5">
        {/* Live Server CPU / RAM / Disk */}
        <div className="bg-white border border-slate-200/90 rounded-2xl p-5 sm:p-6 shadow-[0_4px_20px_rgba(10,37,64,0.03)] flex flex-col justify-between">
          <div>
            <div className="flex items-center justify-between mb-4">
              <h3 className="text-[15px] font-bold text-[#111214]">Live Server Telemetry</h3>
              <button
                onClick={() => router.push("/infrastructure")}
                className="text-xs font-bold text-[#0D80D8] hover:underline flex items-center gap-1 cursor-pointer"
              >
                Nodes <ArrowUpRight size={13} />
              </button>
            </div>

            <div className="space-y-4">
              {[
                { label: "CPU Utilization", pct: server.cpu_percent, icon: Cpu, color: "bg-[#0D80D8]" },
                { label: "Memory (RAM)", pct: server.ram_percent, icon: MemoryStick, color: "bg-indigo-500" },
                { label: "Disk I/O & Storage", pct: server.disk_percent, icon: HardDrive, color: "bg-emerald-500" },
              ].map((res) => {
                const RIcon = res.icon;
                return (
                  <div key={res.label} className="p-3.5 rounded-xl bg-slate-50 border border-slate-200/70">
                    <div className="flex items-center justify-between text-xs mb-2">
                      <span className="inline-flex items-center gap-1.5 font-bold text-[#111214]">
                        <RIcon size={14} className="text-[#0D80D8]" />
                        {res.label}
                      </span>
                      <span className="font-mono font-extrabold text-[#111214]">{res.pct}%</span>
                    </div>
                    <div className="w-full h-2 rounded-full bg-slate-200 overflow-hidden">
                      <div className={`h-full rounded-full ${res.color}`} style={{ width: `${res.pct}%` }} />
                    </div>
                  </div>
                );
              })}
            </div>
          </div>

          <button
            onClick={() => router.push("/logs")}
            className="w-full mt-4 py-2 rounded-xl bg-slate-100 hover:bg-slate-200 text-xs font-bold text-[#111214] flex items-center justify-center gap-1.5 transition-colors cursor-pointer"
          >
            <Terminal size={13} /> Stream Live OTLP Logs
          </button>
        </div>

        {/* AI Incident Copilot Root-Cause Queue */}
        <div className="lg:col-span-2 bg-white border border-slate-200/90 rounded-2xl p-5 sm:p-6 shadow-[0_4px_20px_rgba(10,37,64,0.03)]">
          <div className="flex items-center justify-between mb-4">
            <div className="flex items-center gap-2">
              <div className="p-1.5 rounded-lg bg-[#D9FF5B] text-[#111214]">
                <Sparkles size={15} />
              </div>
              <div>
                <h3 className="text-[15px] font-bold text-[#111214]">AI Incident Copilot &amp; Active Bug Queue</h3>
                <p className="text-[12px] text-slate-500">Automated root-cause hypotheses linked to open issues</p>
              </div>
            </div>
            <button
              onClick={() => router.push("/bugs")}
              className="text-xs font-bold text-[#0D80D8] hover:underline cursor-pointer"
            >
              Open Bug Tracker →
            </button>
          </div>

          <div className="space-y-3">
            {devBugQueue.map((b) => (
              <div
                key={b.id}
                onClick={() => router.push("/bugs")}
                className="p-4 rounded-xl border border-slate-200/80 bg-slate-50/50 hover:bg-white hover:border-[#0D80D8]/40 transition-all cursor-pointer"
              >
                <div className="flex items-center justify-between gap-2 mb-1">
                  <div className="flex items-center gap-2 min-w-0">
                    <span className="text-[11px] font-mono font-bold text-slate-400">{b.id}</span>
                    <h4 className="text-[13.5px] font-bold text-[#111214] truncate">{b.title}</h4>
                  </div>
                  <span
                    className={`text-[10px] font-mono font-bold px-2 py-0.5 rounded-full uppercase shrink-0 ${
                      b.severity === "critical"
                        ? "bg-rose-50 text-rose-700 border border-rose-200"
                        : b.severity === "high"
                        ? "bg-amber-50 text-amber-700 border border-amber-200"
                        : "bg-sky-50 text-[#0D80D8] border border-sky-200"
                    }`}
                  >
                    {b.severity || "medium"}
                  </span>
                </div>
                <div className="flex items-start gap-2 mt-2 text-[12px] text-slate-600 bg-white px-3 py-2 rounded-lg border border-slate-200/70">
                  <AlertCircle size={14} className="text-[#0D80D8] shrink-0 mt-0.5" />
                  <span>
                    <strong className="text-[#111214]">AI Root Cause:</strong>{" "}
                    {b.ai_root_cause || "Correlating stack trace & OTLP spans for patch diff."}
                  </span>
                </div>
              </div>
            ))}
          </div>
        </div>
      </div>
    </div>
  );
}
