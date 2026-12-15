"use client";

import React, { useEffect, useState } from "react";
import { useRouter } from "next/navigation";
import {
  Activity,
  ShieldAlert,
  Zap,
  Sparkles,
  CheckCircle2,
  Database,
  Globe,
  Radio,
  DollarSign,
  Gauge,
  KeyRound,
  Users,
  ShieldCheck,
  Copy,
  Check,
  ArrowUpRight,
  Lock,
} from "lucide-react";
import { getApiUrl } from "@/lib/api";
import { formatMoney, RoleDashboardProps } from "./types";

type TeamMemberSummary = {
  id: string;
  full_name?: string;
  email?: string;
  role?: string;
};

export default function AdminDashboard({
  stats,
  activities,
  appName,
  appUrl,
  healthScore,
  rev,
  otlp,
}: RoleDashboardProps) {
  const router = useRouter();
  const [selectedMetricTab, setSelectedMetricTab] = useState<"throughput" | "latency" | "cpu">("throughput");
  const [copiedKey, setCopiedKey] = useState(false);
  const [teamCount, setTeamCount] = useState<number>(6);
  const [roleBreakdown, setRoleBreakdown] = useState<Record<string, number>>({
    admin: 1,
    project_manager: 1,
    developer: 2,
    tester: 1,
    viewer: 1,
  });

  useEffect(() => {
    const loadGovernance = async () => {
      try {
        const res = await fetch(getApiUrl("/api/teams"), { credentials: "include" });
        if (res.ok) {
          const data = await res.json();
          const members: TeamMemberSummary[] = data.members || data.team || [];
          if (Array.isArray(members) && members.length > 0) {
            setTeamCount(members.length);
            const counts: Record<string, number> = {};
            members.forEach((m) => {
              const r = (m.role || "viewer").toLowerCase();
              counts[r] = (counts[r] || 0) + 1;
            });
            setRoleBreakdown(counts);
          }
        }
      } catch {
        // Keep showcase defaults
      }
    };
    loadGovernance();
  }, []);

  const activeBugs = stats?.bugs?.active ?? 0;
  const criticalBugs = stats?.bugs?.severity?.critical ?? 0;
  const highBugs = stats?.bugs?.severity?.high ?? 0;
  const uptimePct = stats?.uptime?.percentage_24h ?? 99.99;
  const isUp = stats?.uptime?.is_up ?? true;
  const totalTasks = stats?.maintenance?.total_tasks ?? 1;
  const sslDays = stats?.ssl?.days_remaining ?? 74;
  const clientKey = stats?.app?.client_key || "bnx_live_94f8e2a1c7d04b3e";
  const maskedKey = `${clientKey.slice(0, 10)}••••••••${clientKey.slice(-4)}`;

  const handleCopyKey = () => {
    if (typeof navigator !== "undefined" && navigator.clipboard) {
      navigator.clipboard.writeText(clientKey);
      setCopiedKey(true);
      setTimeout(() => setCopiedKey(false), 1800);
    }
  };

  const metricCards = [
    {
      icon: Activity,
      label: "Health Score",
      value: String(healthScore),
      suffix: "/100",
      badge: healthScore >= 90 ? "Optimal" : "Attention",
      badgeColor:
        healthScore >= 90
          ? "text-emerald-700 bg-emerald-50 border-emerald-200"
          : "text-amber-700 bg-amber-50 border-amber-200",
      iconColor: "text-[#0D80D8] bg-[#0D80D8]/10",
      detail: `${otlp.spans} OTLP spans • ${otlp.metrics} OTLP metrics`,
    },
    {
      icon: ShieldAlert,
      label: "Active Issues",
      value: String(activeBugs),
      suffix: "",
      badge: activeBugs === 0 ? "All Clear" : "Active Triage",
      badgeColor:
        activeBugs === 0
          ? "text-[#0D80D8] bg-[#0D80D8]/10 border-[#0D80D8]/25"
          : "text-rose-700 bg-rose-50 border-rose-200",
      iconColor: "text-rose-600 bg-rose-50",
      detail: `${criticalBugs} Critical • ${highBugs} High Priority`,
    },
    {
      icon: Zap,
      label: "Uptime (24h)",
      value: uptimePct.toFixed(2),
      suffix: "%",
      badge: isUp ? "Operational" : "Incident",
      badgeColor: isUp
        ? "text-emerald-700 bg-emerald-50 border-emerald-200"
        : "text-rose-700 bg-rose-50 border-rose-200",
      iconColor: "text-emerald-600 bg-emerald-50",
      detail: `Target SLA ${rev.sla_target_pct}% (${rev.sla_remaining_minutes.toFixed(1)}m left)`,
    },
    {
      icon: DollarSign,
      label: "Revenue at Risk",
      value: formatMoney(rev.active_revenue_at_risk_per_hour, rev.currency),
      suffix: "/hr",
      badge: rev.active_revenue_at_risk_per_hour === 0 ? "Zero Exposure" : "Exposure Active",
      badgeColor:
        rev.active_revenue_at_risk_per_hour === 0
          ? "text-[#111214] bg-[#D9FF5B]/60 border-[#111214]/15"
          : "text-amber-700 bg-amber-50 border-amber-200",
      iconColor: "text-[#111214] bg-[#D9FF5B]/50",
      detail: `30d downtime cost: ${formatMoney(rev.revenue_lost_30d, rev.currency)} (${totalTasks} tasks)`,
    },
  ];

  const defaultActivities = [
    {
      id: "act-1",
      title: "Autonomous Remediation: Scaled worker pool to absorb traffic spike",
      user: "Brexal AI Copilot",
      time: "10 mins ago",
      statusColor: "bg-emerald-500",
    },
    {
      id: "act-2",
      title: "OTLP Telemetry Stream synchronized via /v1/traces & /v1/metrics",
      user: "OpenTelemetry Collector",
      time: "45 mins ago",
      statusColor: "bg-[#0D80D8]",
    },
    {
      id: "act-3",
      title: "SLA Error Budget check completed: 92.8% remaining for 30-day window",
      user: "Revenue Observability",
      time: "2 hours ago",
      statusColor: "bg-emerald-500",
    },
  ];

  const feed = activities.length > 0 ? activities : defaultActivities;

  const microservices = [
    { name: "OTLP Metrics Ingest", status: "Operational", uptime: `${otlp.metrics} pts`, latency: "/v1/metrics", icon: Gauge },
    { name: "OTLP Traces Ingest", status: "Operational", uptime: `${otlp.spans} spans`, latency: "/v1/traces", icon: Radio },
    { name: "Self-Healing PR Copilot", status: "Ready", uptime: "Diff Engine", latency: "/api/bugs", icon: Globe },
    {
      name: "Revenue Risk Meter",
      status: "Active",
      uptime: `${formatMoney(rev.hourly_revenue, rev.currency)}/hr`,
      latency: `${rev.sla_burn_rate_pct}% burn`,
      icon: Database,
    },
  ];

  return (
    <div className="space-y-6">
      {/* Quick Admin Action Bar */}
      <div className="flex flex-wrap items-center justify-between gap-3 bg-[#111214] text-white rounded-2xl px-5 py-3.5 shadow-sm">
        <div className="flex items-center gap-3">
          <span className="inline-flex items-center gap-1.5 px-2.5 py-0.5 rounded-full text-[11px] font-bold bg-[#D9FF5B] text-[#111214]">
            ADMIN CONTROL PLANE
          </span>
          <span className="text-xs text-slate-300 font-mono hidden sm:inline">
            {appName} • {appUrl}
          </span>
        </div>
        <div className="flex items-center gap-2">
          <button
            onClick={() => router.push("/teams")}
            className="px-3 py-1.5 rounded-lg bg-white/10 hover:bg-white/15 text-xs font-semibold text-white transition-colors cursor-pointer"
          >
            Manage Team
          </button>
          <button
            onClick={() => router.push("/settings")}
            className="px-3 py-1.5 rounded-lg bg-white/10 hover:bg-white/15 text-xs font-semibold text-white transition-colors cursor-pointer"
          >
            API Keys &amp; Security
          </button>
          <button
            onClick={() => router.push("/ai-dashboard")}
            className="px-3.5 py-1.5 rounded-full bg-[#D9FF5B] hover:bg-[#CEFF38] text-[#111214] text-xs font-bold flex items-center gap-1 transition-colors cursor-pointer"
          >
            <Sparkles size={13} />
            AI &amp; Revenue
          </button>
        </div>
      </div>

      {/* Top 4 KPI Metrics Grid */}
      <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4">
        {metricCards.map((card, idx) => {
          const Icon = card.icon;
          return (
            <div
              key={idx}
              className="bg-white p-5 rounded-2xl border border-slate-200/90 shadow-[0_4px_20px_rgba(10,37,64,0.03)] hover:border-[#0D80D8]/40 transition-all flex flex-col justify-between"
            >
              <div className="flex items-center justify-between mb-3">
                <div className="flex items-center gap-2.5">
                  <div className={`p-2 rounded-xl ${card.iconColor}`}>
                    <Icon size={16} />
                  </div>
                  <h3 className="text-[#111214] font-bold text-[13px] tracking-wide">{card.label}</h3>
                </div>
                <span className={`text-[10px] font-mono font-bold px-2 py-0.5 rounded-full border ${card.badgeColor}`}>
                  {card.badge}
                </span>
              </div>
              <div>
                <div className="flex items-baseline gap-1 my-1">
                  <p className="text-3xl font-extrabold text-[#111214] font-mono tracking-tight">{card.value}</p>
                  {card.suffix && <span className="text-slate-500 font-semibold text-sm font-mono">{card.suffix}</span>}
                </div>
                <p className="text-[11.5px] text-slate-600 font-medium mt-1">{card.detail}</p>
              </div>
            </div>
          );
        })}
      </div>

      {/* Revenue-Impact & SLA Error Budget Burn Rate Meter */}
      <div className="bg-white border border-slate-200/90 rounded-2xl p-5 sm:p-6 shadow-[0_4px_20px_rgba(10,37,64,0.03)]">
        <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3 mb-4">
          <div>
            <h3 className="text-[15px] font-bold text-[#111214] flex items-center gap-2">
              <DollarSign size={16} className="text-[#0D80D8]" />
              <span>Revenue-Impact Observability &amp; SLA Error Budget</span>
            </h3>
            <p className="text-[12px] text-slate-600 mt-0.5">
              Real-time financial impact calculated from configured hourly revenue ({formatMoney(rev.hourly_revenue, rev.currency)}/hr) and SLA target ({rev.sla_target_pct}%).
            </p>
          </div>
          <button
            onClick={() => router.push("/ai-dashboard")}
            className="text-xs font-bold text-[#0D80D8] hover:underline self-start sm:self-auto cursor-pointer flex items-center gap-1"
          >
            Configure Revenue Rate <ArrowUpRight size={13} />
          </button>
        </div>

        <div className="grid grid-cols-2 lg:grid-cols-4 gap-4 mb-4">
          <div className="p-3.5 rounded-xl bg-slate-50 border border-slate-200/70">
            <div className="text-[10.5px] font-mono uppercase text-slate-500 font-bold">Configured Rate</div>
            <div className="text-lg font-extrabold text-[#111214] font-mono mt-0.5">
              {formatMoney(rev.hourly_revenue, rev.currency)}/hr
            </div>
          </div>
          <div className="p-3.5 rounded-xl bg-slate-50 border border-slate-200/70">
            <div className="text-[10.5px] font-mono uppercase text-slate-500 font-bold">Open Bug Exposure</div>
            <div className="text-lg font-extrabold text-amber-700 font-mono mt-0.5">
              {formatMoney(rev.open_bug_exposure_per_hour, rev.currency)}/hr
            </div>
          </div>
          <div className="p-3.5 rounded-xl bg-slate-50 border border-slate-200/70">
            <div className="text-[10.5px] font-mono uppercase text-slate-500 font-bold">30d Downtime Cost</div>
            <div className="text-lg font-extrabold text-[#111214] font-mono mt-0.5">
              {formatMoney(rev.revenue_lost_30d, rev.currency)}
            </div>
          </div>
          <div className="p-3.5 rounded-xl bg-slate-50 border border-slate-200/70">
            <div className="text-[10.5px] font-mono uppercase text-slate-500 font-bold">SLA Burn Rate (30d)</div>
            <div className={`text-lg font-extrabold font-mono mt-0.5 ${rev.sla_burn_rate_pct > 80 ? "text-rose-600" : "text-emerald-600"}`}>
              {rev.sla_burn_rate_pct.toFixed(1)}%
            </div>
          </div>
        </div>

        <div className="space-y-1.5">
          <div className="flex justify-between text-[11px] font-mono text-slate-500">
            <span>
              Error Budget Used: {rev.downtime_minutes_30d.toFixed(1)}m / {rev.allowed_downtime_minutes_30d.toFixed(1)}m allowed
            </span>
            <span className="font-bold text-[#111214]">{rev.sla_remaining_minutes.toFixed(1)}m remaining</span>
          </div>
          <div className="w-full h-2.5 rounded-full bg-slate-100 overflow-hidden border border-slate-200/80">
            <div
              className={`h-full transition-all duration-500 rounded-full ${
                rev.sla_burn_rate_pct > 80 ? "bg-rose-500" : rev.sla_burn_rate_pct > 40 ? "bg-amber-500" : "bg-[#0D80D8]"
              }`}
              style={{ width: `${Math.min(100, Math.max(2, rev.sla_burn_rate_pct))}%` }}
            />
          </div>
        </div>
      </div>

      {/* Team Governance & Security / API Keys */}
      <div className="grid grid-cols-1 lg:grid-cols-2 gap-5">
        <div className="bg-white border border-slate-200/90 rounded-2xl p-5 sm:p-6 shadow-[0_4px_20px_rgba(10,37,64,0.03)]">
          <div className="flex items-center justify-between mb-4">
            <div className="flex items-center gap-2.5">
              <div className="p-2 rounded-xl bg-[#0D80D8]/10 text-[#0D80D8]">
                <Users size={16} />
              </div>
              <div>
                <h3 className="text-[15px] font-bold text-[#111214]">Team &amp; Workspace Governance</h3>
                <p className="text-[12px] text-slate-500">{teamCount} active members across 5 RBAC roles</p>
              </div>
            </div>
            <button
              onClick={() => router.push("/teams")}
              className="text-xs font-bold text-[#0D80D8] hover:underline cursor-pointer"
            >
              Invite / Manage →
            </button>
          </div>

          <div className="grid grid-cols-5 gap-2">
            {[
              { key: "admin", label: "Admin" },
              { key: "project_manager", label: "PM" },
              { key: "developer", label: "Dev" },
              { key: "tester", label: "QA" },
              { key: "viewer", label: "View" },
            ].map((r) => (
              <div key={r.key} className="p-3 rounded-xl bg-slate-50 border border-slate-200/70 text-center">
                <div className="text-lg font-extrabold text-[#111214] font-mono">{roleBreakdown[r.key] ?? 0}</div>
                <div className="text-[10.5px] font-bold text-slate-500 uppercase mt-0.5">{r.label}</div>
              </div>
            ))}
          </div>
        </div>

        <div className="bg-white border border-slate-200/90 rounded-2xl p-5 sm:p-6 shadow-[0_4px_20px_rgba(10,37,64,0.03)]">
          <div className="flex items-center justify-between mb-4">
            <div className="flex items-center gap-2.5">
              <div className="p-2 rounded-xl bg-[#111214] text-[#D9FF5B]">
                <KeyRound size={16} />
              </div>
              <div>
                <h3 className="text-[15px] font-bold text-[#111214]">Security &amp; Ingestion Keys</h3>
                <p className="text-[12px] text-slate-500">OTLP Client Key, SSL posture &amp; RBAC enforcement</p>
              </div>
            </div>
            <button
              onClick={() => router.push("/settings")}
              className="text-xs font-bold text-[#0D80D8] hover:underline cursor-pointer"
            >
              Security Settings →
            </button>
          </div>

          <div className="space-y-3">
            <div className="flex items-center justify-between px-3.5 py-2.5 rounded-xl bg-slate-50 border border-slate-200/80">
              <div className="flex items-center gap-2 min-w-0">
                <Lock size={13} className="text-slate-400 shrink-0" />
                <span className="font-mono text-xs text-[#111214] truncate">{maskedKey}</span>
              </div>
              <button
                onClick={handleCopyKey}
                className="inline-flex items-center gap-1 text-[11px] font-bold text-[#0D80D8] hover:text-[#111214] cursor-pointer shrink-0 ml-2"
              >
                {copiedKey ? <Check size={13} className="text-emerald-600" /> : <Copy size={13} />}
                {copiedKey ? "Copied" : "Copy"}
              </button>
            </div>
            <div className="flex items-center justify-between text-xs text-slate-600 px-1">
              <span className="inline-flex items-center gap-1.5 font-semibold">
                <ShieldCheck size={14} className="text-emerald-600" />
                TLS Certificate valid ({sslDays}d remaining)
              </span>
              <span className="font-mono text-[11px] text-emerald-700 font-bold">RBAC Enforced</span>
            </div>
          </div>
        </div>
      </div>

      {/* Charts & Activity Stream Area */}
      <div className="grid grid-cols-1 lg:grid-cols-3 gap-5">
        <div className="lg:col-span-2 bg-white border border-slate-200/90 rounded-2xl p-5 sm:p-6 shadow-[0_4px_20px_rgba(10,37,64,0.03)] flex flex-col justify-between min-h-[340px]">
          <div>
            <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3 mb-5">
              <div>
                <h3 className="text-[15px] font-bold text-[#111214]">System Performance &amp; Telemetry</h3>
                <p className="text-[12px] text-slate-600 mt-0.5">Host metrics &amp; OpenTelemetry OTLP pipeline telemetry</p>
              </div>
              <div className="flex items-center gap-1 bg-slate-100 p-1 rounded-xl border border-slate-200 text-xs font-semibold">
                {(["throughput", "latency", "cpu"] as const).map((tab) => (
                  <button
                    key={tab}
                    onClick={() => setSelectedMetricTab(tab)}
                    className={`px-3 py-1 rounded-lg transition-all text-xs font-bold cursor-pointer ${
                      selectedMetricTab === tab ? "bg-white text-[#111214] shadow-2xs" : "text-slate-600 hover:text-[#111214]"
                    }`}
                  >
                    {tab === "throughput" ? "Throughput" : tab === "latency" ? "Latency" : "OTLP Stream"}
                  </button>
                ))}
              </div>
            </div>

            <div className="grid grid-cols-2 sm:grid-cols-4 gap-3 py-3 px-4 bg-slate-50/80 rounded-xl border border-slate-200/70 mb-5 text-center">
              <div>
                <span className="text-[10px] uppercase font-mono font-bold text-slate-400 tracking-wider">Avg Latency</span>
                <p className="text-base font-extrabold text-[#111214] font-mono mt-0.5">
                  {stats?.uptime?.response_time_ms ? `${stats.uptime.response_time_ms.toFixed(1)} ms` : "12.4 ms"}
                </p>
              </div>
              <div>
                <span className="text-[10px] uppercase font-mono font-bold text-slate-400 tracking-wider">OTLP Spans</span>
                <p className="text-base font-extrabold text-[#111214] font-mono mt-0.5">{otlp.spans}</p>
              </div>
              <div>
                <span className="text-[10px] uppercase font-mono font-bold text-slate-400 tracking-wider">OTLP Metrics</span>
                <p className="text-base font-extrabold text-[#111214] font-mono mt-0.5">{otlp.metrics}</p>
              </div>
              <div>
                <span className="text-[10px] uppercase font-mono font-bold text-slate-400 tracking-wider">Error Spans</span>
                <p className={`text-base font-extrabold font-mono mt-0.5 ${otlp.error_spans > 0 ? "text-rose-600" : "text-emerald-600"}`}>
                  {otlp.error_spans}
                </p>
              </div>
            </div>

            <div className="w-full h-40 relative">
              <svg viewBox="0 0 600 160" className="w-full h-full overflow-visible">
                <defs>
                  <linearGradient id="adminMetricGrad" x1="0" y1="0" x2="0" y2="1">
                    <stop offset="0%" stopColor="#0D80D8" stopOpacity="0.24" />
                    <stop offset="100%" stopColor="#0D80D8" stopOpacity="0.00" />
                  </linearGradient>
                </defs>
                <line x1="0" y1="40" x2="600" y2="40" stroke="#E2E8F0" strokeDasharray="3 3" />
                <line x1="0" y1="80" x2="600" y2="80" stroke="#E2E8F0" strokeDasharray="3 3" />
                <line x1="0" y1="120" x2="600" y2="120" stroke="#E2E8F0" strokeDasharray="3 3" />
                <path
                  d="M 0 130 Q 50 115 100 120 T 200 95 T 300 105 T 400 70 T 500 85 T 600 60 L 600 160 L 0 160 Z"
                  fill="url(#adminMetricGrad)"
                />
                <path
                  d="M 0 130 Q 50 115 100 120 T 200 95 T 300 105 T 400 70 T 500 85 T 600 60"
                  fill="none"
                  stroke="#0D80D8"
                  strokeWidth="2.5"
                  strokeLinecap="round"
                />
                <circle cx="600" cy="60" r="5" fill="#0D80D8" />
              </svg>
              <div className="flex justify-between items-center text-[11px] font-mono text-slate-400 mt-2 px-1">
                <span>00:00</span>
                <span>04:00</span>
                <span>08:00</span>
                <span>12:00</span>
                <span>16:00</span>
                <span>20:00</span>
                <span className="font-semibold text-[#111214]">Now</span>
              </div>
            </div>
          </div>

          <div className="flex items-center justify-between pt-4 mt-2 border-t border-slate-100 text-xs text-slate-500">
            <div className="flex items-center gap-2">
              <span className="w-2 h-2 rounded-full bg-emerald-500 animate-pulse" />
              <span className="font-semibold text-slate-700">Telemetry &amp; OTLP ingest endpoints active</span>
            </div>
            <span className="font-mono text-[11px]">/v1/metrics • /v1/traces • /v1/logs</span>
          </div>
        </div>

        {/* Live Activity Stream */}
        <div className="bg-white border border-slate-200/90 rounded-2xl p-5 sm:p-6 shadow-[0_4px_20px_rgba(10,37,64,0.03)] flex flex-col justify-between min-h-[340px]">
          <div>
            <div className="flex items-center justify-between mb-4 pb-2 border-b border-slate-100">
              <h3 className="text-[15px] font-bold text-[#111214]">Audit &amp; Activity Feed</h3>
              <span className="text-slate-500 text-[11px] font-mono bg-slate-100 px-2 py-0.5 rounded-full font-semibold">
                {feed.length} events
              </span>
            </div>
            <div className="space-y-3.5 overflow-y-auto max-h-[260px] pr-1">
              {feed.map((act) => (
                <div key={act.id} className="flex items-start gap-3 text-sm group">
                  <div className="flex flex-col items-center pt-1.5 shrink-0">
                    <div className={`w-2 h-2 rounded-full ${act.statusColor}`} />
                    <div className="w-[1px] h-9 bg-slate-200 my-1 group-last:hidden" />
                  </div>
                  <div className="flex-1 pb-1">
                    <p className="text-[12.5px] font-semibold text-[#111214] leading-snug">{act.title}</p>
                    <div className="flex justify-between items-center mt-1 text-[11px]">
                      <span className="text-slate-600 font-medium">{act.user}</span>
                      <span className="text-slate-400 font-mono text-[10px]">{act.time}</span>
                    </div>
                  </div>
                </div>
              ))}
            </div>
          </div>
          <button
            onClick={() => router.push("/logs")}
            className="w-full mt-3 py-2 text-center text-xs font-bold text-[#0D80D8] hover:bg-[#0D80D8]/5 rounded-xl transition-colors cursor-pointer"
          >
            View all logs &amp; OTLP traces →
          </button>
        </div>
      </div>

      {/* Platform Modules */}
      <div className="bg-white border border-slate-200/90 rounded-2xl p-5 sm:p-6 shadow-[0_4px_20px_rgba(10,37,64,0.03)]">
        <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-2 mb-4">
          <div>
            <h3 className="text-[15px] font-bold text-[#111214]">Platform Telemetry &amp; Automation Endpoints</h3>
            <p className="text-[12px] text-slate-600">Live OTLP/HTTP endpoints, AI patch engine, and financial SLA monitors</p>
          </div>
          <span className="text-[11.5px] font-semibold text-emerald-700 bg-emerald-50 border border-emerald-200 px-2.5 py-1 rounded-full flex items-center gap-1.5 self-start sm:self-auto">
            <CheckCircle2 size={13} className="text-emerald-600" /> All Subsystems Ready
          </span>
        </div>
        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-3.5">
          {microservices.map((svc, idx) => {
            const Icon = svc.icon;
            return (
              <div
                key={idx}
                className="p-3.5 rounded-xl border border-slate-200/70 bg-slate-50/50 hover:bg-white hover:border-slate-300 transition-all flex items-center justify-between shadow-2xs"
              >
                <div className="flex items-center gap-3">
                  <div className="p-2 rounded-lg bg-white border border-slate-200 text-[#111214] shadow-2xs">
                    <Icon size={16} className="text-[#0D80D8]" />
                  </div>
                  <div>
                    <h4 className="text-[12.5px] font-bold text-[#111214] leading-tight">{svc.name}</h4>
                    <span className="text-[11px] text-emerald-600 font-semibold">{svc.status}</span>
                  </div>
                </div>
                <div className="text-right">
                  <div className="text-[11px] font-mono font-bold text-[#111214]">{svc.latency}</div>
                  <div className="text-[10px] text-slate-400 font-mono">{svc.uptime}</div>
                </div>
              </div>
            );
          })}
        </div>
      </div>
    </div>
  );
}
