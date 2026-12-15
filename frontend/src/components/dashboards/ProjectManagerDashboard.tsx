"use client";

import React, { useEffect, useState } from "react";
import { useRouter } from "next/navigation";
import {
  Kanban,
  Map,
  Bug as BugIcon,
  Users,
  ShieldCheck,
  Clock,
  ArrowUpRight,
  CheckCircle2,
  AlertTriangle,
} from "lucide-react";
import { getApiUrl } from "@/lib/api";
import { RoleDashboardProps } from "./types";

type BugSummary = {
  id: string;
  title: string;
  severity?: string;
  status?: string;
  assignee_name?: string;
};

type MilestoneSummary = {
  id: string;
  title: string;
  status?: string;
  progress?: number;
  target_date?: string;
};

export default function ProjectManagerDashboard({
  stats,
  appName,
  healthScore,
  rev,
}: RoleDashboardProps) {
  const router = useRouter();
  const [bugs, setBugs] = useState<BugSummary[]>([]);
  const [milestones, setMilestones] = useState<MilestoneSummary[]>([]);

  useEffect(() => {
    const loadPmData = async () => {
      try {
        const [bRes, rRes] = await Promise.all([
          fetch(getApiUrl("/api/bugs"), { credentials: "include" }),
          fetch(getApiUrl("/api/roadmap"), { credentials: "include" }),
        ]);
        if (bRes.ok) {
          const bData = await bRes.json();
          const list = bData.bugs || bData.items || [];
          if (Array.isArray(list) && list.length > 0) setBugs(list.slice(0, 8));
        }
        if (rRes.ok) {
          const rData = await rRes.json();
          const items = rData.items || rData.roadmap || rData.milestones || [];
          if (Array.isArray(items) && items.length > 0) setMilestones(items.slice(0, 4));
        }
      } catch {
        // Use showcase defaults
      }
    };
    loadPmData();
  }, []);

  const totalBugs = stats?.bugs?.total ?? 14;
  const activeBugs = stats?.bugs?.active ?? 5;
  const resolvedBugs = stats?.bugs?.resolved ?? 9;
  const completionPct = totalBugs > 0 ? Math.round((resolvedBugs / totalBugs) * 100) : 78;
  const uptimePct = stats?.uptime?.percentage_24h ?? 99.99;

  const triageQueue: BugSummary[] =
    bugs.length > 0
      ? bugs.filter((b) => b.status !== "resolved").slice(0, 4)
      : [
          { id: "BUG-104", title: "Checkout webhook retry timeout on burst traffic", severity: "critical", status: "open", assignee_name: "Unassigned" },
          { id: "BUG-109", title: "Mobile nav drawer overlap on Safari 17", severity: "high", status: "in_progress", assignee_name: "Aarav S." },
          { id: "BUG-112", title: "CSV export missing timezone offset header", severity: "medium", status: "testing", assignee_name: "Priya K." },
        ];

  const roadmapList: MilestoneSummary[] =
    milestones.length > 0
      ? milestones
      : [
          { id: "rm-1", title: "RBAC & Multi-Role Workspace Governance", status: "in_progress", progress: 85, target_date: "Q4 Sprint 12" },
          { id: "rm-2", title: "OTLP Distributed Trace Correlation", status: "completed", progress: 100, target_date: "Q4 Sprint 11" },
          { id: "rm-3", title: "Automated SLA Breach Escalation", status: "planned", progress: 35, target_date: "Q1 Sprint 1" },
        ];

  const workload = [
    { name: "Backend & OTLP", owner: "2 Developers", assigned: 4, capacity: 6, pct: 67 },
    { name: "Frontend & UI", owner: "2 Developers", assigned: 3, capacity: 5, pct: 60 },
    { name: "QA Verification", owner: "1 Tester", assigned: 2, capacity: 4, pct: 50 },
  ];

  const kpis = [
    {
      icon: Kanban,
      label: "Sprint Completion",
      value: `${completionPct}%`,
      badge: "On Track",
      badgeClass: "bg-[#D9FF5B]/60 text-[#111214] border-[#111214]/15",
      detail: `${resolvedBugs} resolved • ${activeBugs} active items`,
    },
    {
      icon: Map,
      label: "Roadmap Milestones",
      value: String(roadmapList.length),
      badge: "Active Quarter",
      badgeClass: "bg-[#0D80D8]/10 text-[#0D80D8] border-[#0D80D8]/25",
      detail: `${roadmapList.filter((m) => m.status === "completed").length} completed • ${appName}`,
    },
    {
      icon: BugIcon,
      label: "Triage Queue",
      value: String(triageQueue.length),
      badge: triageQueue.some((b) => b.severity === "critical") ? "Needs Triage" : "Balanced",
      badgeClass: "bg-amber-50 text-amber-700 border-amber-200",
      detail: `${stats?.bugs?.severity?.critical ?? 0} critical • ${stats?.bugs?.severity?.high ?? 0} high`,
    },
    {
      icon: ShieldCheck,
      label: "SLA Compliance",
      value: `${uptimePct.toFixed(2)}%`,
      badge: `Target ${rev.sla_target_pct}%`,
      badgeClass: "bg-emerald-50 text-emerald-700 border-emerald-200",
      detail: `Health ${healthScore}/100 • ${rev.sla_remaining_minutes.toFixed(1)}m budget left`,
    },
  ];

  return (
    <div className="space-y-6">
      {/* PM Header Strip */}
      <div className="flex flex-wrap items-center justify-between gap-3 bg-white border border-slate-200 rounded-2xl px-5 py-3.5 shadow-2xs">
        <div className="flex items-center gap-3">
          <span className="px-2.5 py-1 rounded-full text-[11px] font-bold bg-[#0D80D8] text-white">
            DELIVERY &amp; SPRINT HUB
          </span>
          <span className="text-xs text-slate-600 font-medium">
            Coordinate sprint velocity, bug triage, and milestone delivery for <strong className="text-[#111214]">{appName}</strong>
          </span>
        </div>
        <div className="flex items-center gap-2">
          <button
            onClick={() => router.push("/kanban")}
            className="px-3.5 py-1.5 rounded-lg bg-slate-100 hover:bg-slate-200 text-[#111214] text-xs font-bold transition-colors cursor-pointer"
          >
            Open Kanban
          </button>
          <button
            onClick={() => router.push("/roadmap")}
            className="px-3.5 py-1.5 rounded-full bg-[#D9FF5B] hover:bg-[#CEFF38] text-[#111214] text-xs font-bold transition-colors cursor-pointer"
          >
            Manage Roadmap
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

      {/* Sprint Kanban Progress & Roadmap Milestones */}
      <div className="grid grid-cols-1 lg:grid-cols-2 gap-5">
        <div className="bg-white border border-slate-200/90 rounded-2xl p-5 sm:p-6 shadow-[0_4px_20px_rgba(10,37,64,0.03)]">
          <div className="flex items-center justify-between mb-4">
            <div>
              <h3 className="text-[15px] font-bold text-[#111214]">Sprint Kanban Distribution</h3>
              <p className="text-[12px] text-slate-500">Current workflow stage breakdown</p>
            </div>
            <button
              onClick={() => router.push("/kanban")}
              className="text-xs font-bold text-[#0D80D8] hover:underline flex items-center gap-1 cursor-pointer"
            >
              Board <ArrowUpRight size={13} />
            </button>
          </div>

          <div className="grid grid-cols-2 sm:grid-cols-4 gap-3 mb-5">
            {[
              { stage: "Open", count: Math.max(1, Math.round(activeBugs * 0.4)), bar: "bg-slate-400" },
              { stage: "In Progress", count: Math.max(1, Math.round(activeBugs * 0.35)), bar: "bg-[#0D80D8]" },
              { stage: "Testing", count: Math.max(1, Math.round(activeBugs * 0.25)), bar: "bg-amber-500" },
              { stage: "Resolved", count: resolvedBugs, bar: "bg-emerald-500" },
            ].map((col) => (
              <div key={col.stage} className="p-3.5 rounded-xl bg-slate-50 border border-slate-200/70">
                <div className="flex items-center justify-between">
                  <span className="text-[11px] font-bold text-slate-500 uppercase">{col.stage}</span>
                  <span className={`w-2 h-2 rounded-full ${col.bar}`} />
                </div>
                <div className="text-2xl font-extrabold text-[#111214] font-mono mt-1">{col.count}</div>
              </div>
            ))}
          </div>

          <div className="space-y-1.5">
            <div className="flex justify-between text-xs font-semibold text-slate-600">
              <span>Overall Sprint Progress</span>
              <span className="font-mono text-[#111214]">{completionPct}%</span>
            </div>
            <div className="w-full h-2.5 rounded-full bg-slate-100 overflow-hidden">
              <div className="h-full bg-[#0D80D8] rounded-full transition-all" style={{ width: `${completionPct}%` }} />
            </div>
          </div>
        </div>

        {/* Roadmap Milestones */}
        <div className="bg-white border border-slate-200/90 rounded-2xl p-5 sm:p-6 shadow-[0_4px_20px_rgba(10,37,64,0.03)]">
          <div className="flex items-center justify-between mb-4">
            <div>
              <h3 className="text-[15px] font-bold text-[#111214]">Roadmap Milestones</h3>
              <p className="text-[12px] text-slate-500">Strategic deliverables &amp; target windows</p>
            </div>
            <button
              onClick={() => router.push("/roadmap")}
              className="text-xs font-bold text-[#0D80D8] hover:underline flex items-center gap-1 cursor-pointer"
            >
              Full Roadmap <ArrowUpRight size={13} />
            </button>
          </div>
          <div className="space-y-3">
            {roadmapList.map((m) => (
              <div key={m.id} className="p-3.5 rounded-xl bg-slate-50/70 border border-slate-200/70">
                <div className="flex items-center justify-between gap-2 mb-1.5">
                  <span className="text-[13px] font-bold text-[#111214] truncate">{m.title}</span>
                  <span className="text-[10.5px] font-mono font-semibold text-slate-500 shrink-0">
                    {m.target_date || "Active"}
                  </span>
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
      </div>

      {/* Bug Triage Queue & Team Workload */}
      <div className="grid grid-cols-1 lg:grid-cols-3 gap-5">
        <div className="lg:col-span-2 bg-white border border-slate-200/90 rounded-2xl p-5 sm:p-6 shadow-[0_4px_20px_rgba(10,37,64,0.03)]">
          <div className="flex items-center justify-between mb-4">
            <div>
              <h3 className="text-[15px] font-bold text-[#111214]">Bug Triage Queue</h3>
              <p className="text-[12px] text-slate-500">Prioritize incoming issues and assign owners</p>
            </div>
            <button
              onClick={() => router.push("/bugs")}
              className="text-xs font-bold text-[#0D80D8] hover:underline cursor-pointer"
            >
              Triage All →
            </button>
          </div>
          <div className="divide-y divide-slate-100">
            {triageQueue.map((b) => (
              <div key={b.id} className="py-3 flex items-center justify-between gap-3">
                <div className="min-w-0">
                  <div className="flex items-center gap-2">
                    <span className="text-[11px] font-mono font-bold text-slate-400">{b.id}</span>
                    <span
                      className={`text-[10px] font-mono font-bold px-2 py-0.5 rounded-full uppercase ${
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
                  <p className="text-[13px] font-semibold text-[#111214] truncate mt-0.5">{b.title}</p>
                </div>
                <div className="text-right shrink-0">
                  <div className="text-[11px] font-semibold text-slate-700">{b.assignee_name || "Unassigned"}</div>
                  <div className="text-[10.5px] font-mono text-slate-400 uppercase">{b.status || "open"}</div>
                </div>
              </div>
            ))}
          </div>
        </div>

        {/* Team Workload & SLA */}
        <div className="bg-white border border-slate-200/90 rounded-2xl p-5 sm:p-6 shadow-[0_4px_20px_rgba(10,37,64,0.03)] flex flex-col justify-between">
          <div>
            <div className="flex items-center gap-2 mb-4">
              <Users size={16} className="text-[#0D80D8]" />
              <h3 className="text-[15px] font-bold text-[#111214]">Team Workload</h3>
            </div>
            <div className="space-y-4">
              {workload.map((w) => (
                <div key={w.name}>
                  <div className="flex justify-between text-xs mb-1">
                    <span className="font-bold text-[#111214]">{w.name}</span>
                    <span className="font-mono text-slate-500">
                      {w.assigned}/{w.capacity} active
                    </span>
                  </div>
                  <div className="w-full h-2 rounded-full bg-slate-100 overflow-hidden">
                    <div className="h-full bg-[#0D80D8] rounded-full" style={{ width: `${w.pct}%` }} />
                  </div>
                  <p className="text-[11px] text-slate-400 mt-1">{w.owner}</p>
                </div>
              ))}
            </div>
          </div>
          <div className="mt-5 pt-3 border-t border-slate-100 flex items-center justify-between text-xs">
            <span className="inline-flex items-center gap-1.5 font-semibold text-emerald-700">
              <CheckCircle2 size={14} /> SLA {rev.sla_target_pct}% Compliant
            </span>
            <span className="inline-flex items-center gap-1 font-mono text-slate-500">
              <Clock size={12} /> {rev.sla_remaining_minutes.toFixed(0)}m buffer
            </span>
          </div>
        </div>
      </div>
    </div>
  );
}
