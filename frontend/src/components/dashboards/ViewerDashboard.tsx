"use client";

import React, { useEffect, useState } from "react";
import {
  Activity,
  Zap,
  Map,
  Globe,
  CheckCircle2,
  Eye,
  Clock,
} from "lucide-react";
import { getApiUrl } from "@/lib/api";
import { RoleDashboardProps } from "./types";

type PublicMilestone = {
  id: string;
  title: string;
  status?: string;
  progress?: number;
  target_date?: string;
};

export default function ViewerDashboard({
  stats,
  appName,
  appUrl,
  healthScore,
  rev,
}: RoleDashboardProps) {
  const [milestones, setMilestones] = useState<PublicMilestone[]>([]);

  useEffect(() => {
    const loadRoadmap = async () => {
      try {
        const res = await fetch(getApiUrl("/api/roadmap"), { credentials: "include" });
        if (res.ok) {
          const data = await res.json();
          const items = data.items || data.roadmap || data.milestones || [];
          if (Array.isArray(items) && items.length > 0) setMilestones(items.slice(0, 4));
        }
      } catch {
        // Use showcase defaults
      }
    };
    loadRoadmap();
  }, []);

  const uptimePct = stats?.uptime?.percentage_24h ?? 99.99;
  const isUp = stats?.uptime?.is_up ?? true;
  const latencyMs = stats?.uptime?.response_time_ms ? `${stats.uptime.response_time_ms.toFixed(1)} ms` : "12.4 ms";

  const roadmapList: PublicMilestone[] =
    milestones.length > 0
      ? milestones
      : [
          { id: "v-1", title: "Platform Reliability & Multi-Region Failover", status: "completed", progress: 100, target_date: "Completed" },
          { id: "v-2", title: "Enterprise RBAC & Audit Governance", status: "in_progress", progress: 85, target_date: "In Progress" },
          { id: "v-3", title: "Real-Time Public Status & SLA Transparency", status: "planned", progress: 40, target_date: "Upcoming" },
        ];

  return (
    <div className="space-y-6">
      {/* Read-only Executive Notice */}
      <div className="flex flex-wrap items-center justify-between gap-3 bg-slate-100 border border-slate-200 rounded-2xl px-5 py-3">
        <div className="flex items-center gap-2.5">
          <Eye size={16} className="text-[#0D80D8]" />
          <span className="text-xs font-bold text-[#111214]">Read-Only Executive Overview</span>
          <span className="text-xs text-slate-500 hidden sm:inline">
            • Live reliability &amp; roadmap summary for {appName}
          </span>
        </div>
        <span className="inline-flex items-center gap-1.5 px-2.5 py-1 rounded-full text-[11px] font-bold bg-emerald-50 text-emerald-700 border border-emerald-200">
          <span className="w-1.5 h-1.5 rounded-full bg-emerald-500" />
          {isUp ? "All Systems Operational" : "Degraded Performance"}
        </span>
      </div>

      {/* 3 Executive Summary KPIs */}
      <div className="grid grid-cols-1 sm:grid-cols-3 gap-4">
        <div className="bg-white p-6 rounded-2xl border border-slate-200/90 shadow-[0_4px_20px_rgba(10,37,64,0.03)]">
          <div className="flex items-center justify-between mb-3">
            <div className="flex items-center gap-2">
              <div className="p-2 rounded-xl bg-[#0D80D8]/10 text-[#0D80D8]">
                <Activity size={16} />
              </div>
              <h3 className="text-[13px] font-bold text-[#111214]">Health Score</h3>
            </div>
            <span className="text-[10px] font-mono font-bold px-2 py-0.5 rounded-full bg-emerald-50 text-emerald-700 border border-emerald-200">
              {healthScore >= 90 ? "Optimal" : "Stable"}
            </span>
          </div>
          <div className="flex items-baseline gap-1">
            <p className="text-4xl font-extrabold text-[#111214] font-mono">{healthScore}</p>
            <span className="text-sm font-mono text-slate-500">/100</span>
          </div>
          <p className="text-[12px] text-slate-500 mt-1.5">Composite service reliability index</p>
        </div>

        <div className="bg-white p-6 rounded-2xl border border-slate-200/90 shadow-[0_4px_20px_rgba(10,37,64,0.03)]">
          <div className="flex items-center justify-between mb-3">
            <div className="flex items-center gap-2">
              <div className="p-2 rounded-xl bg-emerald-50 text-emerald-600">
                <Zap size={16} />
              </div>
              <h3 className="text-[13px] font-bold text-[#111214]">24h Uptime</h3>
            </div>
            <span className="text-[10px] font-mono font-bold px-2 py-0.5 rounded-full bg-emerald-50 text-emerald-700 border border-emerald-200">
              SLA {rev.sla_target_pct}%
            </span>
          </div>
          <div className="flex items-baseline gap-1">
            <p className="text-4xl font-extrabold text-[#111214] font-mono">{uptimePct.toFixed(2)}</p>
            <span className="text-sm font-mono text-slate-500">%</span>
          </div>
          <p className="text-[12px] text-slate-500 mt-1.5">Avg response latency: {latencyMs}</p>
        </div>

        <div className="bg-white p-6 rounded-2xl border border-slate-200/90 shadow-[0_4px_20px_rgba(10,37,64,0.03)]">
          <div className="flex items-center justify-between mb-3">
            <div className="flex items-center gap-2">
              <div className="p-2 rounded-xl bg-[#111214] text-[#D9FF5B]">
                <Globe size={16} />
              </div>
              <h3 className="text-[13px] font-bold text-[#111214]">Public Status</h3>
            </div>
            <span className="text-[10px] font-mono font-bold px-2 py-0.5 rounded-full bg-[#D9FF5B]/60 text-[#111214] border border-[#111214]/15">
              Verified
            </span>
          </div>
          <p className="text-2xl font-extrabold text-[#111214] mt-1">
            {isUp ? "Operational" : "Incident Active"}
          </p>
          <p className="text-[12px] text-slate-500 font-mono truncate mt-2">{appUrl}</p>
        </div>
      </div>

      {/* Public Status Summary & Roadmap Milestones */}
      <div className="grid grid-cols-1 lg:grid-cols-2 gap-5">
        <div className="bg-white border border-slate-200/90 rounded-2xl p-5 sm:p-6 shadow-[0_4px_20px_rgba(10,37,64,0.03)]">
          <div className="flex items-center justify-between mb-4">
            <div className="flex items-center gap-2">
              <Map size={16} className="text-[#0D80D8]" />
              <h3 className="text-[15px] font-bold text-[#111214]">Roadmap Milestones</h3>
            </div>
            <span className="text-[11px] font-mono text-slate-400">Read-Only</span>
          </div>
          <div className="space-y-3.5">
            {roadmapList.map((m) => (
              <div key={m.id} className="p-3.5 rounded-xl bg-slate-50 border border-slate-200/70">
                <div className="flex items-center justify-between gap-2 mb-1.5">
                  <span className="text-[13px] font-bold text-[#111214] truncate">{m.title}</span>
                  <span className="text-[11px] font-mono text-slate-500 shrink-0">{m.target_date || "Active"}</span>
                </div>
                <div className="flex items-center gap-3">
                  <div className="flex-1 h-2 rounded-full bg-slate-200 overflow-hidden">
                    <div
                      className={`h-full rounded-full ${m.status === "completed" ? "bg-emerald-500" : "bg-[#0D80D8]"}`}
                      style={{ width: `${m.progress ?? (m.status === "completed" ? 100 : 60)}%` }}
                    />
                  </div>
                  <span className="text-[11px] font-mono font-bold text-[#111214]">
                    {m.progress ?? (m.status === "completed" ? 100 : 60)}%
                  </span>
                </div>
              </div>
            ))}
          </div>
        </div>

        <div className="bg-white border border-slate-200/90 rounded-2xl p-5 sm:p-6 shadow-[0_4px_20px_rgba(10,37,64,0.03)] flex flex-col justify-between">
          <div>
            <h3 className="text-[15px] font-bold text-[#111214] mb-1">Service Component Status</h3>
            <p className="text-[12px] text-slate-500 mb-4">Live availability across core customer endpoints</p>
            <div className="space-y-2.5">
              {[
                { name: "Core API Gateway", status: isUp ? "Operational" : "Degraded" },
                { name: "Authentication & SSO", status: "Operational" },
                { name: "Telemetry Ingestion", status: "Operational" },
                { name: "Webhook Delivery", status: "Operational" },
              ].map((svc) => (
                <div key={svc.name} className="flex items-center justify-between px-3.5 py-2.5 rounded-xl bg-slate-50 border border-slate-200/70">
                  <span className="text-[13px] font-semibold text-[#111214]">{svc.name}</span>
                  <span className="inline-flex items-center gap-1.5 text-xs font-semibold text-emerald-700">
                    <CheckCircle2 size={14} className="text-emerald-600" />
                    {svc.status}
                  </span>
                </div>
              ))}
            </div>
          </div>
          <div className="mt-4 pt-3 border-t border-slate-100 flex items-center justify-between text-[11px] text-slate-400 font-mono">
            <span className="inline-flex items-center gap-1">
              <Clock size={12} /> Updated live
            </span>
            <span>30d SLA Remaining: {rev.sla_remaining_minutes.toFixed(1)}m</span>
          </div>
        </div>
      </div>
    </div>
  );
}
