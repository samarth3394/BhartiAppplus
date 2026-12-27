"use client";

import React, { useEffect, useState } from "react";
import Link from "next/link";
import { Cpu, HardDrive, Activity, Terminal, Copy, Check, Server, AlertTriangle } from "lucide-react";
import { getApiUrl } from "@/lib/api";

type EnvMode = "development" | "production";

type ServerMetricPoint = {
  id?: string;
  cpu_percent?: number;
  ram_percent?: number;
  memory_percent?: number;
  disk_percent?: number;
  environment?: string;
  timestamp?: string;
};

type LogAlert = {
  id: string;
  message: string;
  url?: string;
  timestamp?: string;
  level?: string;
};

function Sparkline({ values, color, gradId }: { values: number[]; color: string; gradId: string }) {
  const safeVals = values.length >= 2 ? values : [0, 0, 0, 0, 0];
  const maxV = Math.max(100, ...safeVals);
  const points = safeVals.map((v, i) => {
    const x = (i / (safeVals.length - 1)) * 100;
    const y = 32 - Math.max(0, Math.min(1, v / maxV)) * 28;
    return `${x.toFixed(1)},${y.toFixed(1)}`;
  });
  const linePath = `M ${points.join(" L ")}`;
  const areaPath = `${linePath} L 100,36 L 0,36 Z`;
  return (
    <svg className="w-full h-12 mt-3" viewBox="0 0 100 36" preserveAspectRatio="none" fill="none">
      <defs>
        <linearGradient id={gradId} x1="0" y1="0" x2="0" y2="1">
          <stop offset="0%" stopColor={color} stopOpacity="0.25" />
          <stop offset="100%" stopColor={color} stopOpacity="0" />
        </linearGradient>
      </defs>
      <path d={areaPath} fill={`url(#${gradId})`} />
      <path d={linePath} stroke={color} strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" />
    </svg>
  );
}

export default function InfrastructurePage() {
  const [environment, setEnvironment] = useState<EnvMode>("development");
  const [period, setPeriod] = useState("1h");
  const [copied, setCopied] = useState(false);
  const [metrics, setMetrics] = useState<ServerMetricPoint[]>([]);
  const [agentLogs, setAgentLogs] = useState<LogAlert[]>([]);

  useEffect(() => {
    const loadData = async () => {
      try {
        const [mRes, lRes] = await Promise.all([
          fetch(getApiUrl(`/api/server/metrics?period=${period}&environment=${environment}`), {
            credentials: "include",
          }),
          fetch(getApiUrl(`/api/logs?environment=${environment}&limit=20`), {
            credentials: "include",
          }),
        ]);
        if (mRes.ok) {
          const data = await mRes.json();
          setMetrics(Array.isArray(data.metrics) ? data.metrics : []);
        }
        if (lRes.ok) {
          const lData = await lRes.json();
          setAgentLogs(Array.isArray(lData.logs) ? lData.logs : []);
        }
      } catch {
        // Keep empty state cleanly when offline
      }
    };
    loadData();
  }, [period, environment]);

  const latest = metrics.length > 0 ? metrics[metrics.length - 1] : null;
  const cpuVal = Number((latest?.cpu_percent ?? 0).toFixed(1));
  const ramVal = Number((latest?.ram_percent ?? latest?.memory_percent ?? 0).toFixed(1));
  const diskVal = Number((latest?.disk_percent ?? 0).toFixed(1));
  const isOnline = metrics.length > 0;

  const cpuSeries = metrics.map((m) => m.cpu_percent ?? 0);
  const ramSeries = metrics.map((m) => m.ram_percent ?? m.memory_percent ?? 0);
  const diskSeries = metrics.map((m) => m.disk_percent ?? 0);

  const crashLogs = agentLogs.filter((l) => {
    const m = (l.message || "").toLowerCase();
    return m.includes("process") || m.includes("crash") || m.includes("port") || m.includes("exit") || m.includes("refused");
  });

  const agentCmd = `python agent/nexvora_agent.py --endpoint http://localhost:5000/api/ingest/metrics --key $BREXAL_API_KEY --env ${environment} --watch-port 8000 --watch-process uvicorn --log-file ./app.log`;

  const copyCmd = () => {
    navigator.clipboard.writeText(agentCmd);
    setCopied(true);
    setTimeout(() => setCopied(false), 2000);
  };

  return (
    <div className="space-y-5 max-w-6xl mx-auto pb-10 font-sans">
      {/* Header — Matching Reference 04_Local_Infrastructure */}
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3 pb-4 border-b border-slate-200/80">
        <div className="flex flex-wrap items-center gap-2.5">
          <h1 className="text-2xl sm:text-3xl font-extrabold tracking-tight text-[#111214]">
            {environment === "development" ? "Local Infrastructure" : "Production Infrastructure"}
          </h1>
          <span
            className={`inline-flex items-center gap-1.5 px-2.5 py-0.5 rounded-full text-[11px] font-bold border ${
              isOnline
                ? "bg-emerald-50 text-emerald-700 border-emerald-200"
                : "bg-slate-100 text-slate-600 border-slate-200"
            }`}
          >
            <span className={`w-1.5 h-1.5 rounded-full ${isOnline ? "bg-emerald-500 animate-pulse" : "bg-slate-400"}`} />
            {isOnline ? "Agent online" : "Waiting for agent"}
          </span>
        </div>

        <div className="flex items-center gap-2 flex-wrap">
          <div className="flex bg-[#F1F5F9] p-1 rounded-xl border border-slate-200 text-xs font-bold">
            <button
              onClick={() => setEnvironment("development")}
              className={`px-3 py-1.5 rounded-lg cursor-pointer ${
                environment === "development" ? "bg-[#111214] text-white" : "text-slate-600 hover:text-[#111214]"
              }`}
            >
              Development
            </button>
            <button
              onClick={() => setEnvironment("production")}
              className={`px-3 py-1.5 rounded-lg cursor-pointer ${
                environment === "production" ? "bg-[#111214] text-white" : "text-slate-600 hover:text-[#111214]"
              }`}
            >
              Production
            </button>
          </div>
          <select
            value={period}
            onChange={(e) => setPeriod(e.target.value)}
            className="bg-white border border-slate-200 rounded-xl px-3 py-1.5 text-xs font-bold text-[#111214] cursor-pointer outline-none"
          >
            <option value="1h">Last 1h</option>
            <option value="6h">Last 6h</option>
            <option value="24h">Last 24h</option>
          </select>
        </div>
      </div>

      {/* 3 Metric KPI Cards with Sparklines */}
      <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
        <div className="bg-white border border-slate-200/80 rounded-2xl p-5 shadow-[0_1px_3px_rgba(17,18,20,0.03)]">
          <div className="flex items-center justify-between">
            <span className="text-[11px] font-bold uppercase tracking-wider text-slate-500 flex items-center gap-1.5">
              <Cpu size={13} className="text-violet-600" /> CPU
            </span>
            <span className="text-[10.5px] font-mono text-slate-400">{metrics.length} samples</span>
          </div>
          <div className="text-3xl font-extrabold text-[#111214] mt-1 tabular-nums">{cpuVal}%</div>
          <Sparkline values={cpuSeries} color="#7C3AED" gradId="cpuGrad" />
        </div>

        <div className="bg-white border border-slate-200/80 rounded-2xl p-5 shadow-[0_1px_3px_rgba(17,18,20,0.03)]">
          <div className="flex items-center justify-between">
            <span className="text-[11px] font-bold uppercase tracking-wider text-slate-500 flex items-center gap-1.5">
              <Activity size={13} className="text-blue-600" /> RAM
            </span>
            <span className="text-[10.5px] font-mono text-slate-400">{metrics.length} samples</span>
          </div>
          <div className="text-3xl font-extrabold text-[#111214] mt-1 tabular-nums">{ramVal}%</div>
          <Sparkline values={ramSeries} color="#2563EB" gradId="ramGrad" />
        </div>

        <div className="bg-white border border-slate-200/80 rounded-2xl p-5 shadow-[0_1px_3px_rgba(17,18,20,0.03)]">
          <div className="flex items-center justify-between">
            <span className="text-[11px] font-bold uppercase tracking-wider text-slate-500 flex items-center gap-1.5">
              <HardDrive size={13} className="text-emerald-600" /> Disk
            </span>
            <span className="text-[10.5px] font-mono text-slate-400">{metrics.length} samples</span>
          </div>
          <div className="text-3xl font-extrabold text-[#111214] mt-1 tabular-nums">{diskVal}%</div>
          <Sparkline values={diskSeries} color="#10B981" gradId="diskGrad" />
        </div>
      </div>

      {/* Port / Agent Command & Process Crashes Row */}
      <div className="grid grid-cols-1 lg:grid-cols-2 gap-4">
        <div className="bg-white border border-slate-200/80 rounded-2xl p-5 shadow-[0_1px_3px_rgba(17,18,20,0.03)] space-y-3">
          <div className="flex items-center justify-between">
            <h3 className="text-[15px] font-bold text-[#111214] flex items-center gap-2">
              <Server size={15} className="text-violet-600" /> Port, Process &amp; Log Agent
            </h3>
            <button
              type="button"
              onClick={copyCmd}
              className="inline-flex items-center gap-1 px-2.5 py-1 rounded-lg bg-[#111214] text-white text-[11px] font-bold cursor-pointer hover:bg-slate-800"
            >
              {copied ? <Check size={11} /> : <Copy size={11} />}
              {copied ? "Copied" : "Copy cmd"}
            </button>
          </div>
          <p className="text-xs text-slate-500">
            Run <code className="font-mono text-[11px] bg-slate-100 px-1 py-0.5 rounded">nexvora_agent.py</code> to stream live CPU/RAM/Disk, detect downed ports, catch crashed processes, and tail log files.
          </p>
          <pre className="bg-[#F8FAFC] border border-slate-200 rounded-xl p-3 text-[11px] font-mono text-[#1E293B] overflow-x-auto whitespace-pre-wrap break-all">
            {agentCmd}
          </pre>
        </div>

        <div className="bg-white border border-slate-200/80 rounded-2xl p-5 shadow-[0_1px_3px_rgba(17,18,20,0.03)] space-y-3">
          <div className="flex items-center justify-between">
            <div className="flex items-center gap-2">
              <h3 className="text-[15px] font-bold text-[#111214]">Process &amp; Port Alerts</h3>
              <span className="text-[10.5px] font-bold px-2 py-0.5 rounded-full bg-amber-50 text-amber-700 border border-amber-200">
                {crashLogs.length} alert{crashLogs.length === 1 ? "" : "s"}
              </span>
            </div>
            <Link href="/logs" className="text-xs font-bold text-violet-600 hover:underline">
              View logs →
            </Link>
          </div>

          {crashLogs.length === 0 ? (
            <div className="p-6 rounded-xl bg-[#F8FAFC] border border-slate-200/70 text-center text-xs text-slate-500">
              No port or process crash alerts recorded yet in {environment}.
            </div>
          ) : (
            <div className="space-y-2">
              {crashLogs.slice(0, 4).map((c) => (
                <div key={c.id} className="p-3 rounded-xl bg-rose-50/60 border border-rose-200/80 flex items-start gap-2.5">
                  <AlertTriangle size={14} className="text-rose-600 shrink-0 mt-0.5" />
                  <div className="min-w-0">
                    <p className="text-xs font-mono font-semibold text-[#111214] break-words">{c.message}</p>
                    <span className="text-[10.5px] font-mono text-slate-500">
                      {c.timestamp ? new Date(c.timestamp).toLocaleString() : "recent"}
                    </span>
                  </div>
                </div>
              ))}
            </div>
          )}
        </div>
      </div>

      {/* Recent Log / Metric Feed Table */}
      <div className="bg-white border border-slate-200/80 rounded-2xl overflow-hidden shadow-[0_1px_3px_rgba(17,18,20,0.03)]">
        <div className="px-5 py-3.5 border-b border-slate-100 flex items-center justify-between">
          <h3 className="text-[14.5px] font-bold text-[#111214] flex items-center gap-2">
            <Terminal size={14} className="text-violet-600" /> Recent Telemetry Events
          </h3>
          <span className="text-[11px] font-mono text-slate-500">{agentLogs.length} events</span>
        </div>
        {agentLogs.length === 0 ? (
          <div className="p-8 text-center text-xs text-slate-500">
            No log file or error telemetry received yet for {environment}.
          </div>
        ) : (
          <div className="overflow-x-auto">
            <table className="w-full text-left text-xs">
              <thead className="bg-[#F8FAFC] border-b border-slate-100 text-[11px] text-slate-500">
                <tr>
                  <th className="py-2.5 px-5">Message</th>
                  <th className="py-2.5 px-4">Route</th>
                  <th className="py-2.5 px-4">Level</th>
                  <th className="py-2.5 px-5 text-right">Time</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-100">
                {agentLogs.slice(0, 6).map((l) => (
                  <tr key={l.id} className="hover:bg-violet-50/30">
                    <td className="py-2.5 px-5 font-mono font-semibold text-[#111214] max-w-md truncate">{l.message}</td>
                    <td className="py-2.5 px-4 font-mono text-slate-500">{l.url || "/"}</td>
                    <td className="py-2.5 px-4">
                      <span className="px-2 py-0.5 rounded-full text-[10px] font-bold uppercase bg-violet-50 text-violet-700 border border-violet-200">
                        {l.level || "error"}
                      </span>
                    </td>
                    <td className="py-2.5 px-5 text-right font-mono text-slate-500">
                      {l.timestamp ? new Date(l.timestamp).toLocaleTimeString() : "recent"}
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        )}
      </div>
    </div>
  );
}
