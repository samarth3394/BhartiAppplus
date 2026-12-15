"use client";

import React, { useEffect, useState } from "react";
import { Shield, Eye } from "lucide-react";
import { getApiUrl } from "@/lib/api";
import AdminDashboard from "@/components/dashboards/AdminDashboard";
import ProjectManagerDashboard from "@/components/dashboards/ProjectManagerDashboard";
import DeveloperDashboard from "@/components/dashboards/DeveloperDashboard";
import TesterDashboard from "@/components/dashboards/TesterDashboard";
import ViewerDashboard from "@/components/dashboards/ViewerDashboard";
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
  const [stats, setStats] = useState<DashboardStatsResponse | null>(null);
  const [activities, setActivities] = useState<ActivityItem[]>([]);
  const [actualRole, setActualRole] = useState<AppRole>("admin");
  const [previewRole, setPreviewRole] = useState<AppRole | null>(null);
  const [isDemoOrAdmin, setIsDemoOrAdmin] = useState<boolean>(true);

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

        if (sRes.ok) {
          const sData: DashboardStatsResponse = await sRes.json();
          if (sData.has_app) setStats(sData);
          const rawStatsRole = sData.role ?? sData.current_user_role;
          if (rawStatsRole) {
            resolvedRole = normalizeRole(rawStatsRole);
          }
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
        // Fallback to showcase defaults if offline/unauthenticated
      }
    };
    load();
  }, []);

  const activeRole: AppRole = previewRole ?? actualRole;
  const roleMeta = ROLE_META[activeRole];

  const appName = stats?.app?.name || "Bharti Nexus";
  const appUrl = stats?.app?.url || "https://api.bhartinexus.com";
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
            <span className="inline-flex items-center gap-1.5 px-2.5 py-0.5 rounded-full text-[11px] font-semibold bg-emerald-50 text-emerald-700 border border-emerald-200">
              <span className="w-1.5 h-1.5 rounded-full bg-emerald-500 animate-pulse" />
              Live Production
            </span>
            <span className={`inline-flex items-center gap-1 px-2.5 py-0.5 rounded-full text-[11px] font-bold border ${roleMeta.badgeClass}`}>
              <Shield size={11} />
              {roleMeta.label}
            </span>
            <span className="text-[12px] font-mono text-slate-500">{appUrl}</span>
          </div>
          <h1 className="text-2xl sm:text-3xl font-extrabold tracking-tight text-[#111214]">
            {roleMeta.label} Dashboard
          </h1>
          <p className="text-[13.5px] text-slate-600 mt-1">
            {roleMeta.tagline}{" "}
            <strong className="text-[#111214] font-semibold">({appName})</strong>
          </p>
        </div>

        {/* Optional Role Preview Switcher (for Admin / Demo testing) */}
        {isDemoOrAdmin && (
          <div className="flex flex-col items-start lg:items-end gap-1.5">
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

      {/* Role-Specific Dashboard View */}
      {renderRoleDashboard()}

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
    </div>
  );
}
