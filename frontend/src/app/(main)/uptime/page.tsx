"use client";

import React, { useEffect, useState } from "react";
import Link from "next/link";
import {
  Activity,
  CheckCircle2,
  Settings2,
  Clock,
  ShieldCheck,
  DollarSign,
  Gauge,
  Sparkles,
  Bug,
  ArrowRight,
} from "lucide-react";
import { getApiUrl } from "@/lib/api";
import {
  DashboardStatsResponse,
  DEFAULT_REVENUE_IMPACT,
  formatMoney,
  parseHealthScore,
} from "@/components/dashboards/types";

type EnvMode = "development" | "production";

type IncidentItem = {
  id: string;
  started_at?: string;
  resolved_at?: string | null;
  status_code?: number;
  error_message?: string;
  ai_analysis?: {
    root_cause?: string;
    suggested_fix?: string;
    confidence?: number;
  } | null;
};

export default function UptimePage() {
  const [environment, setEnvironment] = useState<EnvMode>("production");
  const [monitorUrl, setMonitorUrl] = useState("https://api.brexal.com/healthz");
  const [monitoringEnabled, setMonitoringEnabled] = useState(true);
  const [savingSettings, setSavingSettings] = useState(false);
  const [statusMessage, setStatusMessage] = useState("");
  const [stats, setStats] = useState<DashboardStatsResponse | null>(null);
  const [uptimePct24h, setUptimePct24h] = useState<number>(100.0);
  const [avgLatencyMs, setAvgLatencyMs] = useState<number>(12.4);
  const [isUp, setIsUp] = useState<boolean>(true);
  const [incidents, setIncidents] = useState<IncidentItem[]>([]);
  const [creatingBugId, setCreatingBugId] = useState<string | null>(null);

  useEffect(() => {
    const loadUptime = async () => {
      try {
        const [uRes, incRes, dRes] = await Promise.all([
          fetch(getApiUrl("/api/uptime/status"), { credentials: "include" }),
          fetch(getApiUrl("/api/uptime/incidents"), { credentials: "include" }),
          fetch(getApiUrl("/api/dashboard/stats"), { credentials: "include" }),
        ]);

        if (uRes.ok) {
          const u = await uRes.json();
          if (typeof u.is_up === "boolean") setIsUp(u.is_up);
          if (u.app?.production_url || u.app?.url) {
            setMonitorUrl(u.app.production_url || u.app.url);
          }
          if (typeof u.app?.prod_monitoring_enabled === "boolean") {
            setMonitoringEnabled(u.app.prod_monitoring_enabled);
          }
          if (u.stats?.["24h"]) {
            setUptimePct24h(u.stats["24h"].uptime_pct ?? 100.0);
            if (u.stats["24h"].avg_response_ms > 0) {
              setAvgLatencyMs(u.stats["24h"].avg_response_ms);
            }
          }
        }
        if (incRes.ok) {
          const incData = await incRes.json();
          setIncidents(Array.isArray(incData.incidents) ? incData.incidents : []);
        }
        if (dRes.ok) {
          const dData: DashboardStatsResponse = await dRes.json();
          if (dData.has_app) setStats(dData);
        }
      } catch {
        // Keep graceful defaults
      }
    };
    loadUptime();
  }, []);

  const saveSettings = async (e: React.FormEvent) => {
    e.preventDefault();
    setSavingSettings(true);
    try {
      const res = await fetch(getApiUrl("/api/uptime/configure"), {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        credentials: "include",
        body: JSON.stringify({
          production_url: monitorUrl,
          prod_monitoring_enabled: monitoringEnabled,
          monitoring_enabled: monitoringEnabled,
        }),
      });
      if (res.ok) {
        setStatusMessage("Production synthetic probe configuration updated.");
      } else {
        setStatusMessage("Saved locally (connect backend session to persist).");
      }
    } catch {
      setStatusMessage("Network error updating configuration.");
    } finally {
      setSavingSettings(false);
      setTimeout(() => setStatusMessage(""), 3500);
    }
  };

  const handleCreateBugFromIncident = async (incId: string) => {
    setCreatingBugId(incId);
    try {
      const res = await fetch(getApiUrl("/api/bugs/from-source"), {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        credentials: "include",
        body: JSON.stringify({
          source_type: "incident",
          source_id: incId,
          environment: "production",
        }),
      });
      if (res.ok) {
        setStatusMessage("Production incident escalated to Bug Ticket & Kanban.");
      } else {
        setStatusMessage("Unable to create bug ticket from incident.");
      }
    } catch {
      setStatusMessage("Network error creating bug ticket.");
    } finally {
      setCreatingBugId(null);
      setTimeout(() => setStatusMessage(""), 3500);
    }
  };

  const healthScore = parseHealthScore(stats?.health_score);
  const rev = stats?.revenue_impact || DEFAULT_REVENUE_IMPACT;
  const latestIncident = incidents[0] || null;

  return (
    <div className="space-y-6 max-w-6xl mx-auto h-full flex flex-col pb-8 font-sans">
      {/* Header */}
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4 pb-5 border-b border-slate-200/80 shrink-0">
        <div>
          <div className="flex items-center gap-2 mb-1">
            <h1 className="text-2xl sm:text-3xl font-extrabold tracking-tight text-[#0A2540]">
              {environment === "production"
                ? "Production Uptime, SLA & Revenue"
                : "Development Environment (SLA Isolated)"}
            </h1>
            <span
              className={`inline-flex items-center gap-1 px-2.5 py-0.5 rounded-full text-[10.5px] font-bold uppercase tracking-wider border ${
                environment === "development"
                  ? "bg-amber-50 text-amber-700 border-amber-200/80"
                  : isUp
                  ? "bg-emerald-50 text-emerald-700 border-emerald-200/80"
                  : "bg-rose-50 text-rose-700 border-rose-200/80"
              }`}
            >
              <span
                className={`w-1.5 h-1.5 rounded-full ${
                  environment === "development"
                    ? "bg-amber-500"
                    : isUp
                    ? "bg-emerald-500 animate-pulse"
                    : "bg-rose-500 animate-pulse"
                }`}
              ></span>
              {environment === "development"
                ? "Dev Isolated"
                : isUp
                ? "24x7 Operational"
                : "Incident Active"}
            </span>
          </div>
          <p className="text-[13.5px] text-[#425466]">
            {environment === "production"
              ? "24x7 Uptime, Latency, Health Score (0-100), SLA Error Budget Burn Rate, Revenue Lost, and AI Root Cause."
              : "Development telemetry never triggers 24x7 Uptime alerts, SLA Error Budget Burn Rate, or Revenue Lost."}
          </p>
        </div>

        {/* Environment Switcher */}
        <div className="flex bg-[#FAFBFD] p-1 rounded-xl border border-slate-200/90 text-xs font-bold self-start sm:self-auto shadow-2xs">
          <button
            onClick={() => setEnvironment("development")}
            className={`px-3.5 py-2 rounded-lg transition-all cursor-pointer ${
              environment === "development"
                ? "bg-[#111214] text-white shadow-xs"
                : "text-[#425466] hover:text-[#0A2540]"
            }`}
          >
            Development
          </button>
          <button
            onClick={() => setEnvironment("production")}
            className={`px-3.5 py-2 rounded-lg transition-all cursor-pointer ${
              environment === "production"
                ? "bg-[#111214] text-white shadow-xs"
                : "text-[#425466] hover:text-[#0A2540]"
            }`}
          >
            Production
          </button>
        </div>
      </div>

      {statusMessage && (
        <div className="p-3.5 bg-emerald-50/90 border border-emerald-200/90 rounded-xl text-emerald-800 text-[12.5px] font-semibold flex items-center gap-2.5 shadow-sm">
          <CheckCircle2 size={16} className="text-emerald-600 shrink-0" />
          <span>{statusMessage}</span>
        </div>
      )}

      {environment === "development" ? (
        <div className="bg-white border border-slate-200/80 rounded-2xl p-8 shadow-[0_4px_20px_rgba(10,37,64,0.03)] space-y-4">
          <div className="inline-flex items-center gap-2 px-3 py-1 rounded-full bg-amber-50 text-amber-700 border border-amber-200/80 text-xs font-bold">
            Strict Environment Isolation Active
          </div>
          <h2 className="text-xl font-extrabold text-[#0A2540]">
            SLA Burn Rate &amp; Revenue Lost are disabled in Development
          </h2>
          <p className="text-[13.5px] text-[#425466] max-w-2xl leading-relaxed">
            Your local development errors, slow API calls, and <code className="font-mono bg-slate-100 px-1.5 py-0.5 rounded">nexvora_agent.py</code> metrics are strictly isolated from Production Uptime, Health Score (0-100), SLA Error Budget, and Revenue Lost.
          </p>
          <div className="flex flex-wrap gap-3 pt-2">
            <Link
              href="/logs"
              className="inline-flex items-center gap-2 px-4 py-2.5 rounded-xl bg-[#111214] text-white text-xs font-bold hover:bg-slate-800 transition"
            >
              Inspect Dev Errors &amp; Log as Bug <ArrowRight size={14} />
            </Link>
            <Link
              href="/settings"
              className="inline-flex items-center gap-2 px-4 py-2.5 rounded-xl bg-white border border-slate-200 text-[#0A2540] text-xs font-bold hover:bg-slate-50 transition"
            >
              Configure Production Live URL
            </Link>
          </div>
        </div>
      ) : (
        <>
          {/* Production KPI Metrics */}
          <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-5 gap-4">
            <div className="bg-white p-5 rounded-2xl border border-slate-200/80 shadow-[0_4px_20px_rgba(10,37,64,0.03)]">
              <div className="flex items-center justify-between mb-2">
                <span className="text-[11px] font-bold text-[#425466] uppercase tracking-wider flex items-center gap-1.5">
                  <Activity size={14} className="text-emerald-500" /> 24x7 Uptime
                </span>
              </div>
              <p className="text-2xl font-extrabold text-[#0A2540]">{uptimePct24h.toFixed(2)}%</p>
              <span className="text-[11px] text-emerald-600 font-semibold mt-2 block">Production probes only</span>
            </div>

            <div className="bg-white p-5 rounded-2xl border border-slate-200/80 shadow-[0_4px_20px_rgba(10,37,64,0.03)]">
              <div className="flex items-center justify-between mb-2">
                <span className="text-[11px] font-bold text-[#425466] uppercase tracking-wider flex items-center gap-1.5">
                  <Clock size={14} className="text-blue-500" /> Latency
                </span>
              </div>
              <p className="text-2xl font-extrabold text-[#0A2540]">{avgLatencyMs.toFixed(1)} ms</p>
              <span className="text-[11px] text-[#425466] font-medium mt-2 block">Avg HTTP response</span>
            </div>

            <div className="bg-white p-5 rounded-2xl border border-slate-200/80 shadow-[0_4px_20px_rgba(10,37,64,0.03)]">
              <div className="flex items-center justify-between mb-2">
                <span className="text-[11px] font-bold text-[#425466] uppercase tracking-wider flex items-center gap-1.5">
                  <ShieldCheck size={14} className="text-[#111214]" /> Health Score
                </span>
              </div>
              <p className="text-2xl font-extrabold text-[#0A2540]">{healthScore}/100</p>
              <span className="text-[11px] text-[#425466] font-medium mt-2 block">Production composite</span>
            </div>

            <div className="bg-white p-5 rounded-2xl border border-slate-200/80 shadow-[0_4px_20px_rgba(10,37,64,0.03)]">
              <div className="flex items-center justify-between mb-2">
                <span className="text-[11px] font-bold text-[#425466] uppercase tracking-wider flex items-center gap-1.5">
                  <Gauge size={14} className="text-amber-600" /> SLA Burn Rate
                </span>
              </div>
              <p className="text-2xl font-extrabold text-[#0A2540]">{rev.sla_burn_rate_pct.toFixed(1)}%</p>
              <span className="text-[11px] text-[#425466] font-medium mt-2 block">
                {rev.sla_remaining_minutes.toFixed(1)}m budget left
              </span>
            </div>

            <div className="bg-white p-5 rounded-2xl border border-slate-200/80 shadow-[0_4px_20px_rgba(10,37,64,0.03)]">
              <div className="flex items-center justify-between mb-2">
                <span className="text-[11px] font-bold text-[#425466] uppercase tracking-wider flex items-center gap-1.5">
                  <DollarSign size={14} className="text-rose-600" /> Revenue Lost
                </span>
              </div>
              <p className="text-2xl font-extrabold text-[#0A2540]">
                {formatMoney(rev.revenue_lost_30d, rev.currency)}
              </p>
              <span className="text-[11px] text-[#425466] font-medium mt-2 block">30d production impact</span>
            </div>
          </div>

          {/* AI Root Cause + Probe Settings */}
          <div className="grid grid-cols-1 lg:grid-cols-3 gap-6">
            {/* AI Root Cause & Incident Escalation (Step 6) */}
            <div className="lg:col-span-2 bg-white border border-slate-200/80 rounded-2xl p-6 shadow-[0_4px_20px_rgba(10,37,64,0.03)] space-y-4">
              <div className="flex items-center justify-between">
                <div>
                  <h3 className="text-[16px] font-bold text-[#0A2540] flex items-center gap-2">
                    <Sparkles size={16} className="text-[#111214]" /> AI Root Cause &amp; Continuous Loop
                  </h3>
                  <p className="text-[12.5px] text-[#425466]">
                    Production incidents analyzed by AI with one-click Bug Ticket creation.
                  </p>
                </div>
                <span className="text-xs font-mono font-bold bg-[#FAFBFD] text-slate-700 px-3 py-1 rounded-full border border-slate-200/80">
                  {incidents.length} Incidents
                </span>
              </div>

              {incidents.length === 0 ? (
                <div className="p-6 rounded-xl bg-[#FAFBFD] border border-slate-200/70 text-center space-y-2">
                  <p className="text-sm font-bold text-[#0A2540]">No Active Production Incidents</p>
                  <p className="text-xs text-[#425466]">
                    When a production probe fails or a 5xx cascade is detected, AI Root Cause and &quot;Create Bug Ticket&quot; appear here automatically.
                  </p>
                </div>
              ) : (
                <div className="space-y-3">
                  {incidents.slice(0, 4).map((inc) => (
                    <div
                      key={inc.id}
                      className="p-4 rounded-xl bg-[#FAFBFD] border border-slate-200/80 flex flex-col sm:flex-row sm:items-center justify-between gap-3"
                    >
                      <div className="space-y-1">
                        <div className="flex items-center gap-2">
                          <span className="text-[10px] font-bold uppercase px-2 py-0.5 rounded-full bg-rose-50 text-rose-700 border border-rose-200">
                            {inc.resolved_at ? "Resolved" : "Active"}
                          </span>
                          <span className="text-xs font-mono text-slate-500">
                            {inc.started_at ? new Date(inc.started_at).toLocaleString() : "Recent"}
                          </span>
                        </div>
                        <p className="text-[13px] font-bold text-[#0A2540]">
                          {inc.ai_analysis?.root_cause || inc.error_message || `Production outage (${inc.id})`}
                        </p>
                        {inc.ai_analysis?.suggested_fix && (
                          <p className="text-[12px] text-[#425466]">
                            Fix: {inc.ai_analysis.suggested_fix}
                          </p>
                        )}
                      </div>
                      <button
                        type="button"
                        onClick={() => handleCreateBugFromIncident(inc.id)}
                        disabled={creatingBugId === inc.id}
                        className="shrink-0 inline-flex items-center gap-1.5 px-3.5 py-2 rounded-xl bg-[#111214] hover:bg-slate-800 text-white text-xs font-bold cursor-pointer disabled:opacity-50"
                      >
                        <Bug size={13} />
                        {creatingBugId === inc.id ? "Creating..." : "Create Bug Ticket"}
                      </button>
                    </div>
                  ))}
                </div>
              )}

              {latestIncident?.ai_analysis?.root_cause && (
                <div className="p-3.5 rounded-xl bg-slate-50 border border-slate-200 text-xs text-[#0A2540]">
                  <strong>Latest AI Summary:</strong> {latestIncident.ai_analysis.root_cause}
                </div>
              )}
            </div>

            {/* Configure Probe Settings */}
            <div className="bg-white border border-slate-200/80 rounded-2xl p-6 shadow-[0_4px_20px_rgba(10,37,64,0.03)] flex flex-col justify-between">
              <div>
                <h3 className="text-[16px] font-bold text-[#0A2540] mb-1.5 flex items-center gap-2">
                  <Settings2 size={17} className="text-[#111214]" /> Production Monitor Settings
                </h3>
                <p className="text-[12.5px] text-[#425466] mb-5 leading-relaxed">
                  Configure your live Production URL and 24x7 synthetic probe toggle.
                </p>

                <form onSubmit={saveSettings} className="space-y-4">
                  <div>
                    <label className="block text-[11px] font-bold text-[#425466] uppercase tracking-wider mb-1.5">
                      Production Live URL
                    </label>
                    <input
                      type="url"
                      required
                      value={monitorUrl}
                      onChange={(e) => setMonitorUrl(e.target.value)}
                      className="w-full bg-[#FAFBFD] border border-slate-200/90 text-[#0A2540] rounded-xl py-2.5 px-3.5 text-[13px] outline-none focus:border-[#111214] focus:bg-white focus:ring-2 focus:ring-[#111214]/15 font-semibold transition"
                    />
                  </div>

                  <div className="flex items-center justify-between p-3.5 bg-[#FAFBFD] rounded-xl border border-slate-200/70">
                    <span className="text-[13px] font-semibold text-[#0A2540]">24x7 Production Probes</span>
                    <input
                      type="checkbox"
                      checked={monitoringEnabled}
                      onChange={(e) => setMonitoringEnabled(e.target.checked)}
                      className="w-4 h-4 accent-[#111214] cursor-pointer"
                    />
                  </div>

                  <button
                    type="submit"
                    disabled={savingSettings}
                    className="w-full py-2.5 bg-[#0A2540] hover:bg-[#1A385A] text-white rounded-xl text-[13px] font-bold transition-all shadow-[0_2px_8px_rgba(10,37,64,0.12)] cursor-pointer mt-2 disabled:opacity-50"
                  >
                    {savingSettings ? "Updating..." : "Save Production Target"}
                  </button>
                </form>
              </div>
            </div>
          </div>
        </>
      )}
    </div>
  );
}
