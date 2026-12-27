"use client";

import React, { useEffect, useState } from "react";
import Link from "next/link";
import { Shield, Eye, Bug, Cpu, AlertTriangle, Check, ArrowRight, Plug, X } from "lucide-react";
import AgentConnectGuide from "@/components/AgentConnectGuide";
import SetupChecklistBanner from "@/components/SetupChecklistBanner";
import { getApiUrl } from "@/lib/api";
import AdminDashboard from "@/components/dashboards/AdminDashboard";
import ProjectManagerDashboard from "@/components/dashboards/ProjectManagerDashboard";
import DeveloperDashboard from "@/components/dashboards/DeveloperDashboard";
import TesterDashboard from "@/components/dashboards/TesterDashboard";
import ViewerDashboard from "@/components/dashboards/ViewerDashboard";
import { useRouter } from "next/navigation";
import {
  AccessCapability,
  ActivityItem,
  AppRole,
  DashboardStatsResponse,
  DEFAULT_REVENUE_IMPACT,
  normalizeRole,
  parseHealthScore,
  ROLE_ACCESS_MATRIX,
  ROLE_META,
} from "@/components/dashboards/types";

const ALL_ROLES: AppRole[] = ["admin", "project_manager", "developer", "tester", "viewer"];

function capabilityBadge(cap: AccessCapability) {
  switch (cap) {
    case "Full":
      return "bg-[#111214] text-white border-[#111214]";
    case "Edit":
      return "bg-[#111214]/10 text-[#111214] border-[#111214]/25";
    case "QA":
      return "bg-slate-100 text-[#111214] border-slate-200";
    case "View":
      return "bg-slate-100 text-slate-700 border-slate-200";
    default:
      return "bg-slate-100 text-slate-400 border-slate-200";
  }
}

export default function Dashboard() {
  const router = useRouter();
  const [stats, setStats] = useState<DashboardStatsResponse | null>(null);
  const [loading, setLoading] = useState<boolean>(true);
  const [loadError, setLoadError] = useState<boolean>(false);
  const [activities, setActivities] = useState<ActivityItem[]>([]);
  const [actualRole, setActualRole] = useState<AppRole>("admin");
  const [previewRole, setPreviewRole] = useState<AppRole | null>(null);
  const [isDemoOrAdmin, setIsDemoOrAdmin] = useState<boolean>(true);
  const [environment, setEnvironment] = useState<"development" | "production">("development");

  useEffect(() => {
    if (typeof window !== "undefined") {
      const saved = window.localStorage.getItem("brexal_env");
      if (saved === "production" || saved === "development") {
        setEnvironment(saved);
      }
      const onEnvChange = (ev: Event) => {
        const custom = ev as CustomEvent<"development" | "production">;
        if (custom.detail === "development" || custom.detail === "production") {
          setEnvironment(custom.detail);
        }
      };
      window.addEventListener("brexal-env-change", onEnvChange);
      return () => window.removeEventListener("brexal-env-change", onEnvChange);
    }
  }, []);
  const [devLogs, setDevLogs] = useState<Array<{ id: string; message: string; url?: string; timestamp?: string }>>([]);
  const [devCpu, setDevCpu] = useState<number | null>(null);
  const [devRam, setDevRam] = useState<number | null>(null);
  const [loggingBugId, setLoggingBugId] = useState<string | null>(null);
  const [devNotice, setDevNotice] = useState<string>("");
  const [connectOpen, setConnectOpen] = useState<boolean>(false);

  useEffect(() => {
    const load = async () => {
      try {
        const [meRes, sRes, aRes] = await Promise.all([
          fetch(getApiUrl("/api/auth/me"), { credentials: "include" }),
          fetch(getApiUrl("/api/dashboard/stats"), { credentials: "include" }),
          fetch(getApiUrl("/api/dashboard/activity?limit=6"), { credentials: "include" }),
        ]);

        let resolvedRole: AppRole | null = null;

        if (meRes.ok) {
          const meData = await meRes.json();
          const rawMeRole = meData?.role ?? meData?.user?.role;
          if (rawMeRole) {
            resolvedRole = normalizeRole(rawMeRole);
          }
        }

        if (sRes.status === 401 || meRes.status === 401) {
          router.replace("/login");
          return;
        }

        if (sRes.ok) {
          const sData: DashboardStatsResponse = await sRes.json();
          if (sData.has_app === false) {
            router.replace("/onboarding");
            return;
          }
          setStats(sData);
          setLoadError(false);
          const rawStatsRole = sData.role ?? sData.current_user_role;
          if (rawStatsRole) {
            resolvedRole = normalizeRole(rawStatsRole);
          }
        } else {
          setLoadError(true);
        }

        if (resolvedRole) {
          setActualRole(resolvedRole);
          setIsDemoOrAdmin(resolvedRole === "admin");
        }

        if (aRes.ok) {
          const aData = await aRes.json();
          if (aData.activities && aData.activities.length > 0) {
            setActivities(
              aData.activities.map((a: { id: string; action: string; user_name?: string; created_at?: string }) => ({
                id: a.id,
                title: a.action,
                user: a.user_name || "System",
                time: a.created_at
                  ? new Date(a.created_at).toLocaleTimeString([], { hour: "2-digit", minute: "2-digit" })
                  : "recent",
                statusColor: "bg-[#111214]",
              }))
            );
          }
        }
      } catch {
        setLoadError(true);
      } finally {
        setLoading(false);
      }
    };
    load();
  }, [router]);

  useEffect(() => {
    if (environment !== "development" || !stats?.has_app) return;
    const loadDev = async () => {
      try {
        const [lRes, mRes] = await Promise.all([
          fetch(getApiUrl("/api/logs?environment=development&limit=8"), { credentials: "include" }),
          fetch(getApiUrl("/api/server/metrics?environment=development&period=1h"), { credentials: "include" }),
        ]);
        if (lRes.ok) {
          const lData = await lRes.json();
          setDevLogs(Array.isArray(lData.logs) ? lData.logs : []);
        }
        if (mRes.ok) {
          const mData = await mRes.json();
          const list = Array.isArray(mData.metrics) ? mData.metrics : [];
          if (list.length > 0) {
            const last = list[list.length - 1];
            setDevCpu(typeof last.cpu_percent === "number" ? last.cpu_percent : null);
            setDevRam(typeof last.ram_percent === "number" ? last.ram_percent : null);
          }
        }
      } catch {
        // Keep graceful empty state
      }
    };
    loadDev();
  }, [environment, stats?.has_app]);

  const handleLogDevBug = async (logId: string, msg: string) => {
    setLoggingBugId(logId);
    try {
      const res = await fetch(getApiUrl("/api/bugs/from-source"), {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        credentials: "include",
        body: JSON.stringify({
          source_type: "error",
          source_id: logId,
          environment: "development",
        }),
      });
      if (res.ok) {
        setDevNotice(`Pre-deploy bug logged: ${msg.slice(0, 60)}`);
      } else {
        setDevNotice("Could not log bug from this error.");
      }
    } catch {
      setDevNotice("Network error logging bug.");
    } finally {
      setLoggingBugId(null);
      setTimeout(() => setDevNotice(""), 3500);
    }
  };

  const activeRole: AppRole = previewRole ?? actualRole;
  const roleMeta = ROLE_META[activeRole];

  if (loading) {
    return (
      <div className="min-h-[60vh] flex items-center justify-center font-sans">
        <div className="text-sm font-semibold text-slate-500">Loading workspace...</div>
      </div>
    );
  }

  if (loadError && !stats) {
    return (
      <div className="min-h-[60vh] flex flex-col items-center justify-center gap-3 font-sans">
        <div className="text-sm font-semibold text-slate-600">Could not load workspace data.</div>
        <button
          type="button"
          onClick={() => window.location.reload()}
          className="px-4 py-2 rounded-xl bg-[#111214] text-white text-xs font-bold hover:bg-slate-800 cursor-pointer"
        >
          Retry
        </button>
      </div>
    );
  }

  const appName = stats?.app?.name || "No Application Linked";
  const appUrl = stats?.app?.url || "Not configured";
  const healthScore = parseHealthScore(stats?.health_score);
  const rev = stats?.revenue_impact || DEFAULT_REVENUE_IMPACT;
  const otlp = stats?.otlp || { spans: 0, error_spans: 0, metrics: 0 };

  const sharedProps = {
    stats,
    activities,
    appName,
    appUrl,
    healthScore,
    rev,
    otlp,
  };

  const renderRoleDashboard = () => {
    switch (activeRole) {
      case "admin":
        return <AdminDashboard {...sharedProps} />;
      case "project_manager":
        return <ProjectManagerDashboard {...sharedProps} />;
      case "developer":
        return <DeveloperDashboard {...sharedProps} />;
      case "tester":
        return <TesterDashboard {...sharedProps} />;
      case "viewer":
      default:
        return <ViewerDashboard {...sharedProps} />;
    }
  };

  return (
    <div className="space-y-6 max-w-6xl mx-auto font-sans pb-12">
      {/* Top Role-Aware Header */}
      <div className="flex flex-col lg:flex-row lg:items-center justify-between gap-4 pb-5 border-b border-slate-200">
        <div>
          <div className="flex flex-wrap items-center gap-2 mb-1.5">
            <span
              className={`inline-flex items-center gap-1.5 px-2.5 py-0.5 rounded-full text-[11px] font-semibold border ${
                environment === "development"
                  ? "bg-amber-50 text-amber-700 border-amber-200"
                  : "bg-emerald-50 text-emerald-700 border-emerald-200"
              }`}
            >
              <span
                className={`w-1.5 h-1.5 rounded-full ${
                  environment === "development" ? "bg-amber-500" : "bg-emerald-500 animate-pulse"
                }`}
              />
              {environment === "development" ? "Development Isolated" : "Live Production"}
            </span>
            <span className={`inline-flex items-center gap-1 px-2.5 py-0.5 rounded-full text-[11px] font-bold border ${roleMeta.badgeClass}`}>
              <Shield size={11} />
              {roleMeta.label}
            </span>
            <span className="text-[12px] font-mono text-slate-500">
              {environment === "production" ? stats?.app?.production_url || appUrl : appUrl}
            </span>
          </div>
          <h1 className="text-2xl sm:text-3xl font-extrabold tracking-tight text-[#111214]">
            {roleMeta.label} Dashboard
          </h1>
          <p className="text-[13.5px] text-slate-600 mt-1">
            {roleMeta.tagline}{" "}
            <strong className="text-[#111214] font-semibold">({appName})</strong>
          </p>
        </div>

        {/* Role Preview Switcher */}
        <div className="flex flex-col items-start lg:items-end gap-2">
          {isDemoOrAdmin && (
            <div className="flex flex-col items-start lg:items-end gap-1">
              <span className="inline-flex items-center gap-1 text-[10.5px] font-mono font-bold uppercase tracking-wider text-slate-400">
                <Eye size={11} /> Role Preview Switcher
              </span>
              <div className="flex flex-wrap items-center gap-1 bg-slate-100 p-1 rounded-xl border border-slate-200">
                {ALL_ROLES.map((r) => {
                  const isSelected = activeRole === r;
                  return (
                    <button
                      key={r}
                      onClick={() => setPreviewRole(r === actualRole ? null : r)}
                      className={`px-2.5 py-1 rounded-lg text-[11.5px] font-bold transition-all cursor-pointer ${
                        isSelected
                          ? "bg-[#111214] text-white shadow-2xs"
                          : "text-slate-600 hover:text-[#111214] hover:bg-white/60"
                      }`}
                    >
                      {ROLE_META[r].shortLabel}
                    </button>
                  );
                })}
              </div>
            </div>
          )}
        </div>
      </div>

      {/* Environment-Specific Dashboard View */}
      {environment === "development" ? (
        <div className="space-y-5">
          {devNotice && (
            <div className="p-3 bg-emerald-50 border border-emerald-200 rounded-xl text-emerald-800 text-xs font-semibold flex items-center gap-2">
              <Check size={14} className="text-emerald-600 shrink-0" />
              <span>{devNotice}</span>
            </div>
          )}

          {/* KPI Strip — Matching Reference 01_Dev_Overview */}
          <div className="grid grid-cols-1 sm:grid-cols-3 gap-4">
            <div className="bg-white p-5 rounded-2xl border border-slate-200/80 shadow-[0_1px_3px_rgba(17,18,20,0.03)] flex flex-col justify-between">
              <div className="flex items-start justify-between gap-2">
                <div>
                  <span className="text-[11px] font-bold text-slate-500 uppercase tracking-wider block">
                    Dev Errors Caught
                  </span>
                  <p className="text-3xl font-extrabold text-[#111214] mt-1 tabular-nums">
                    {stats?.development?.errors_count ?? devLogs.length}
                  </p>
                </div>
                <svg className="w-24 h-10 shrink-0" viewBox="0 0 100 36" fill="none">
                  <defs>
                    <linearGradient id="devErrGrad" x1="0" y1="0" x2="0" y2="1">
                      <stop offset="0%" stopColor="#8B5CF6" stopOpacity="0.28" />
                      <stop offset="100%" stopColor="#8B5CF6" stopOpacity="0" />
                    </linearGradient>
                  </defs>
                  <path d="M2 28 L18 22 L32 25 L48 16 L64 19 L80 10 L98 13 L98 36 L2 36 Z" fill="url(#devErrGrad)" />
                  <path d="M2 28 L18 22 L32 25 L48 16 L64 19 L80 10 L98 13" stroke="#7C3AED" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" />
                </svg>
              </div>
              <div className="mt-3">
                <span className="inline-flex items-center gap-1 text-[11px] font-bold px-2.5 py-0.5 rounded-full bg-rose-50 text-rose-700 border border-rose-200/80">
                  <AlertTriangle size={11} />
                  {stats?.development?.errors_count ?? devLogs.length} pre-deploy
                </span>
              </div>
            </div>

            <div className="bg-white p-5 rounded-2xl border border-slate-200/80 shadow-[0_1px_3px_rgba(17,18,20,0.03)] flex flex-col justify-between">
              <div className="flex items-start justify-between gap-2">
                <div>
                  <span className="text-[11px] font-bold text-slate-500 uppercase tracking-wider block">
                    Pre-Deploy Bugs
                  </span>
                  <p className="text-3xl font-extrabold text-[#111214] mt-1 tabular-nums">
                    {stats?.development?.bugs_count ?? 0}
                  </p>
                </div>
                <svg className="w-24 h-10 shrink-0" viewBox="0 0 100 36" fill="none">
                  <defs>
                    <linearGradient id="devBugGrad" x1="0" y1="0" x2="0" y2="1">
                      <stop offset="0%" stopColor="#10B981" stopOpacity="0.24" />
                      <stop offset="100%" stopColor="#10B981" stopOpacity="0" />
                    </linearGradient>
                  </defs>
                  <path d="M2 26 L20 20 L38 22 L54 14 L72 16 L88 10 L98 12 L98 36 L2 36 Z" fill="url(#devBugGrad)" />
                  <path d="M2 26 L20 20 L38 22 L54 14 L72 16 L88 10 L98 12" stroke="#10B981" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" />
                </svg>
              </div>
              <div className="mt-3">
                <span className="inline-flex items-center gap-1 text-[11px] font-bold px-2.5 py-0.5 rounded-full bg-amber-50 text-amber-700 border border-amber-200/80">
                  <Bug size={11} />
                  Isolated from Prod SLA
                </span>
              </div>
            </div>

            <div className="bg-white p-5 rounded-2xl border border-slate-200/80 shadow-[0_1px_3px_rgba(17,18,20,0.03)] flex flex-col justify-between">
              <div className="flex items-start justify-between gap-2">
                <div>
                  <span className="text-[11px] font-bold text-slate-500 uppercase tracking-wider block">
                    Local System Agent
                  </span>
                  <div className="flex items-center gap-2 mt-2">
                    <Cpu size={18} className="text-slate-500" />
                    <span
                      className={`inline-flex items-center gap-1.5 text-[11.5px] font-bold px-2.5 py-0.5 rounded-full border ${
                        devCpu !== null
                          ? "bg-emerald-50 text-emerald-700 border-emerald-200"
                          : "bg-slate-100 text-slate-600 border-slate-200"
                      }`}
                    >
                      <span className={`w-1.5 h-1.5 rounded-full ${devCpu !== null ? "bg-emerald-500" : "bg-slate-400"}`} />
                      {devCpu !== null ? "Online" : "Optional"}
                    </span>
                  </div>
                </div>
                {devCpu !== null && (
                  <span className="text-xl font-extrabold text-[#111214] tabular-nums">{devCpu.toFixed(0)}%</span>
                )}
              </div>
              <div className="mt-3 text-[11.5px] font-medium text-slate-500">
                {devRam !== null
                  ? `RAM ${devRam.toFixed(0)}%  |  nexvora_agent.py`
                  : "Connect nexvora_agent.py via Connect button"}
              </div>
            </div>
          </div>

          {/* Middle Row: Error Activity Bar Chart + Setup Checklist */}
          <div className="grid grid-cols-1 lg:grid-cols-3 gap-4">
            <div className="lg:col-span-2 bg-white border border-slate-200/80 rounded-2xl p-5 shadow-[0_1px_3px_rgba(17,18,20,0.03)]">
              <div className="flex items-center justify-between mb-4">
                <h3 className="text-[15px] font-bold text-[#111214]">Error activity</h3>
                <span className="text-[11px] font-mono text-slate-500">
                  {devLogs.length} recent event{devLogs.length === 1 ? "" : "s"}
                </span>
              </div>
              {(() => {
                const buckets = new Array(12).fill(0);
                devLogs.forEach((l) => {
                  const dt = l.timestamp ? new Date(l.timestamp) : null;
                  const idx = dt && !isNaN(dt.getTime()) ? Math.floor(dt.getHours() / 2) : 6;
                  buckets[Math.min(11, Math.max(0, idx))] += 1;
                });
                const maxVal = Math.max(1, ...buckets);
                const labels = ["00", "02", "04", "06", "08", "10", "12", "14", "16", "18", "20", "22"];
                return (
                  <div className="h-44 flex items-end justify-between gap-2 pt-4 px-2 border-b border-slate-100">
                    {buckets.map((count, i) => {
                      const pct = count > 0 ? Math.max(12, Math.round((count / maxVal) * 100)) : 5;
                      const isPeak = count > 0 && count === maxVal;
                      return (
                        <div key={i} className="flex-1 flex flex-col items-center gap-1.5 h-full justify-end">
                          <div
                            title={`${labels[i]}:00 — ${count} event${count === 1 ? "" : "s"}`}
                            className={`w-full max-w-[26px] rounded-t-md transition-all ${
                              isPeak
                                ? "bg-violet-600"
                                : count > 0
                                ? "bg-violet-300"
                                : "bg-slate-100"
                            }`}
                            style={{ height: `${pct}%` }}
                          />
                          <span className="text-[10px] font-mono text-slate-400">{labels[i]}:00</span>
                        </div>
                      );
                    })}
                  </div>
                );
              })()}
            </div>

            <div className="lg:col-span-1">
              <SetupChecklistBanner
                appId={stats?.app?.id}
                hasGithubRepo={Boolean((stats?.app as { github_repo?: string } | undefined)?.github_repo)}
                hasDevErrors={(stats?.development?.errors_count ?? devLogs.length) > 0}
                hasProdUrl={Boolean(stats?.app?.production_url)}
                onOpenConnect={() => setConnectOpen(true)}
              />
            </div>
          </div>

          {/* Recent Development Errors Table — Matching Reference 01_Dev_Overview */}
          <div className="bg-white border border-slate-200/80 rounded-2xl overflow-hidden shadow-[0_1px_3px_rgba(17,18,20,0.03)]">
            <div className="flex items-center justify-between px-5 py-4 border-b border-slate-100">
              <h3 className="text-[15px] font-bold text-[#111214]">Recent Development Errors</h3>
              <Link
                href="/logs"
                className="inline-flex items-center gap-1 text-xs font-bold text-violet-600 hover:text-violet-700 hover:underline"
              >
                View logs <ArrowRight size={13} />
              </Link>
            </div>

            {devLogs.length === 0 ? (
              <div className="p-8 text-center text-xs text-slate-500">
                No development errors ingested yet. Click <strong>Connect</strong> in the top bar to install the SDK and send your first event.
              </div>
            ) : (
              <div className="overflow-x-auto">
                <table className="w-full text-left text-[12.5px]">
                  <thead className="bg-[#F8FAFC] border-b border-slate-100 text-[11px] font-semibold text-slate-500">
                    <tr>
                      <th className="py-2.5 px-5">Time</th>
                      <th className="py-2.5 px-4">Error</th>
                      <th className="py-2.5 px-4">Route</th>
                      <th className="py-2.5 px-4">Status</th>
                      <th className="py-2.5 px-5 text-right">Action</th>
                    </tr>
                  </thead>
                  <tbody className="divide-y divide-slate-100">
                    {devLogs.map((log) => (
                      <tr key={log.id} className="hover:bg-violet-50/30 transition">
                        <td className="py-3 px-5 font-mono text-[11.5px] text-slate-500 whitespace-nowrap">
                          {log.timestamp ? new Date(log.timestamp).toLocaleTimeString() : "recent"}
                        </td>
                        <td className="py-3 px-4 font-mono font-semibold text-[#111214] max-w-md truncate">
                          {log.message}
                        </td>
                        <td className="py-3 px-4 font-mono text-[11.5px] text-slate-600 whitespace-nowrap">
                          {log.url || "/"}
                        </td>
                        <td className="py-3 px-4 whitespace-nowrap">
                          <span className="inline-flex items-center gap-1.5 px-2.5 py-0.5 rounded-full text-[11px] font-bold bg-rose-50 text-rose-700 border border-rose-200/80">
                            <span className="w-1.5 h-1.5 rounded-full bg-rose-500" />
                            Open
                          </span>
                        </td>
                        <td className="py-3 px-5 text-right whitespace-nowrap space-x-3">
                          <button
                            type="button"
                            onClick={() => handleLogDevBug(log.id, log.message)}
                            disabled={loggingBugId === log.id}
                            className="text-xs font-bold text-slate-600 hover:text-[#111214] cursor-pointer disabled:opacity-50"
                          >
                            {loggingBugId === log.id ? "Logging..." : "Log Bug"}
                          </button>
                          <Link
                            href="/logs"
                            className="inline-flex items-center gap-1 text-xs font-bold text-violet-600 hover:text-violet-700 hover:underline"
                          >
                            Inspect →
                          </Link>
                        </td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>
            )}
          </div>
        </div>
      ) : (
        renderRoleDashboard()
      )}

      {/* Role Access Matrix Summary */}
      <div className="bg-white border border-slate-200/90 rounded-2xl p-5 sm:p-6 shadow-[0_4px_20px_rgba(10,37,64,0.03)]">
        <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-2 mb-4">
          <div>
            <h3 className="text-[15px] font-bold text-[#111214]">Role Access Matrix</h3>
            <p className="text-[12px] text-slate-500">
              Permission boundaries enforced across all 5 workspace roles
            </p>
          </div>
          <span className="text-[11px] font-mono font-semibold text-slate-500 bg-slate-100 px-2.5 py-1 rounded-full self-start sm:self-auto">
            Active View: {roleMeta.label}
          </span>
        </div>

        <div className="overflow-x-auto">
          <table className="w-full text-left border-collapse">
            <thead>
              <tr className="border-b border-slate-200 text-[11px] font-mono uppercase text-slate-500">
                <th className="py-2.5 pr-4 font-bold">Platform Module</th>
                {ALL_ROLES.map((r) => (
                  <th
                    key={r}
                    className={`py-2.5 px-3 text-center font-bold ${
                      activeRole === r ? "text-[#111214]" : "text-slate-500"
                    }`}
                  >
                    {ROLE_META[r].shortLabel}
                  </th>
                ))}
              </tr>
            </thead>
            <tbody className="divide-y divide-slate-100 text-[12.5px]">
              {ROLE_ACCESS_MATRIX.map((row) => (
                <tr key={row.module} className="hover:bg-slate-50/70 transition-colors">
                  <td className="py-2.5 pr-4 font-semibold text-[#111214]">{row.module}</td>
                  {ALL_ROLES.map((r) => {
                    const cap = row[r];
                    return (
                      <td key={r} className="py-2.5 px-3 text-center">
                        <span
                          className={`inline-block text-[10.5px] font-mono font-bold px-2.5 py-0.5 rounded-full border ${capabilityBadge(
                            cap
                          )}`}
                        >
                          {cap}
                        </span>
                      </td>
                    );
                  })}
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      </div>

      {connectOpen && (
        <div className="fixed inset-0 z-50 bg-black/40 backdrop-blur-xs flex items-center justify-center p-4">
          <div className="bg-white border border-slate-200 rounded-2xl max-w-2xl w-full p-6 shadow-2xl max-h-[90vh] overflow-y-auto">
            <div className="flex items-center justify-between gap-3 pb-4 mb-4 border-b border-slate-100">
              <div>
                <h2 className="text-lg font-extrabold text-[#111214]">
                  Connect Backend &amp; Agent ({appName})
                </h2>
                <p className="text-xs text-slate-500 mt-0.5">
                  Install the BREXAL server agent, backend error SDK, or OpenTelemetry variables in your project.
                </p>
              </div>
              <button
                type="button"
                onClick={() => setConnectOpen(false)}
                className="p-2 rounded-lg text-slate-400 hover:text-[#111214] hover:bg-slate-100 cursor-pointer"
              >
                <X size={16} />
              </button>
            </div>
            <AgentConnectGuide
              appName={appName}
              devKey={stats?.app?.dev_api_key || stats?.app?.client_key || ""}
              prodKey={stats?.app?.prod_api_key || stats?.app?.client_key || ""}
              defaultEnvironment={environment}
            />
          </div>
        </div>
      )}
    </div>
  );
}
