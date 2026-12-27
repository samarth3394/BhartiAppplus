"use client";

import React, { useCallback, useEffect, useState } from "react";
import { Search, X, Copy, Check, Activity, Bug, Clock, CheckCircle2, EyeOff, RotateCcw, Trash2 } from "lucide-react";
import { getApiUrl } from "@/lib/api";

type EnvMode = "development" | "production";

type LogEntry = {
  id: string;
  level: "error" | "warn" | "info";
  message: string;
  stack: string;
  url: string;
  ip: string;
  timestamp: string;
  status_code: number;
  environment?: string;
  severity?: string;
  occurrence_count?: number;
  first_seen?: string;
  last_seen?: string;
  status?: string;
  branch?: string | null;
  commit_sha?: string | null;
  release?: string | null;
  resolved_stack?: string | null;
};

const DEFAULT_LOGS: LogEntry[] = [
  {
    id: "log-101",
    level: "error",
    message: "ConnectionRefusedError: [Errno 111] Connection refused to 10.0.4.12:5432 (Postgres Primary Pool)",
    stack: `File "/app/core/database.py", line 84, in get_db_connection\n    conn = pool.acquire(timeout=2.0)`,
    url: "/api/v1/telemetry/ingest",
    ip: "172.31.28.14",
    timestamp: "2 mins ago",
    status_code: 500,
    environment: "production",
  },
  {
    id: "log-102",
    level: "warn",
    message: "RateLimitExceeded: Client key crossed burst threshold of 2,500 req/s",
    stack: `RateLimiter: Ingress IP 104.28.19.44 exceeded token bucket allocation.`,
    url: "/v1/ai/inference",
    ip: "104.28.19.44",
    timestamp: "8 mins ago",
    status_code: 429,
    environment: "production",
  },
];

type TraceSpan = {
  id: string;
  trace_id: string;
  span_id: string;
  service_name: string;
  span_name: string;
  status_code: number;
  duration_ms: number;
  timestamp: string;
  environment?: string;
  attributes?: Record<string, unknown>;
};

export default function LogsPage() {
  const [environment, setEnvironment] = useState<EnvMode>("development");
  const [logs, setLogs] = useState<LogEntry[]>([]);
  const [spans, setSpans] = useState<TraceSpan[]>([]);
  const [viewMode, setViewMode] = useState<"logs" | "traces" | "slow">("logs");
  const [search, setSearch] = useState("");
  const [levelFilter, setLevelFilter] = useState<string>("all");
  const [statusFilter, setStatusFilter] = useState<string>("all");
  const [timeRange, setTimeRange] = useState<string>("all");
  const [statusCodeFilter, setStatusCodeFilter] = useState<string>("all");
  const [branchFilter, setBranchFilter] = useState<string>("");
  const [serviceFilter, setServiceFilter] = useState<string>("");
  const [isLive, setIsLive] = useState<boolean>(true);
  const [updatingStatusId, setUpdatingStatusId] = useState<string | null>(null);
  const [cleaningLogs, setCleaningLogs] = useState<boolean>(false);
  const [selectedLog, setSelectedLog] = useState<LogEntry | null>(null);
  const [showRawStack, setShowRawStack] = useState(false);
  const [copied, setCopied] = useState(false);
  const [creatingBugId, setCreatingBugId] = useState<string | null>(null);
  const [bugNotice, setBugNotice] = useState<string>("");

  const mapApiLog = useCallback(
    (l: {
      id: string;
      message: string;
      stack_trace?: string;
      url?: string;
      timestamp?: string;
      first_seen?: string;
      last_seen?: string;
      environment?: string;
      level?: string;
      severity?: string;
      status_code?: number | null;
      occurrence_count?: number;
      status?: string;
      branch?: string | null;
      commit_sha?: string | null;
      release?: string | null;
      metadata?: Record<string, unknown>;
    }): LogEntry => {
      const rawLevel = (l.level || "error").toLowerCase();
      const level: "error" | "warn" | "info" =
        rawLevel === "warn" || rawLevel === "warning"
          ? "warn"
          : rawLevel === "info" || rawLevel === "debug"
          ? "info"
          : "error";
      const statusCode =
        typeof l.status_code === "number"
          ? l.status_code
          : level === "info"
          ? 200
          : level === "warn"
          ? 400
          : 500;
      return {
        id: l.id,
        level,
        message: l.message,
        stack: l.stack_trace || JSON.stringify(l.metadata || {}, null, 2),
        url: l.url || "/api/ingest",
        ip: String(l.metadata?.service || l.environment || environment),
        timestamp: (l.last_seen || l.timestamp)
          ? new Date(l.last_seen || l.timestamp || "").toLocaleString()
          : "recent",
        status_code: statusCode,
        environment: l.environment || environment,
        severity: l.severity || "high",
        occurrence_count: l.occurrence_count || 1,
        first_seen: l.first_seen,
        last_seen: l.last_seen,
        status: l.status || "open",
        branch: l.branch || null,
        commit_sha: l.commit_sha || null,
        release: l.release || null,
        resolved_stack: typeof l.metadata?.resolved_stack === "string" ? l.metadata.resolved_stack : null,
      };
    },
    [environment]
  );

  const fetchTelemetry = useCallback(async () => {
    try {
      const params = new URLSearchParams({ environment });
      if (levelFilter !== "all") params.set("level", levelFilter);
      if (statusFilter !== "all") params.set("status", statusFilter);
      if (timeRange !== "all") params.set("time_range", timeRange);
      if (statusCodeFilter !== "all") params.set("status_code", statusCodeFilter);
      if (branchFilter.trim()) params.set("branch", branchFilter.trim());
      if (serviceFilter.trim()) params.set("service_name", serviceFilter.trim());

      const [logsRes, tracesRes] = await Promise.all([
        fetch(getApiUrl(`/api/logs?${params.toString()}`), { credentials: "include" }),
        fetch(getApiUrl(`/api/traces?environment=${environment}`), { credentials: "include" }),
      ]);
      if (logsRes.ok) {
        const d = await logsRes.json();
        const rawLogs = Array.isArray(d.logs) ? d.logs : [];
        const mapped: LogEntry[] = rawLogs.map(mapApiLog);
        setLogs(mapped);
        setSelectedLog((prev) => (prev ? mapped.find((m) => m.id === prev.id) || mapped[0] || null : mapped[0] || null));
      }
      if (tracesRes.ok) {
        const t = await tracesRes.json();
        setSpans(Array.isArray(t.spans) ? t.spans : []);
      }
    } catch {
      // Keep fallback when unauthenticated
    }
  }, [environment, levelFilter, statusFilter, timeRange, statusCodeFilter, branchFilter, serviceFilter, mapApiLog]);

  useEffect(() => {
    fetchTelemetry();
  }, [fetchTelemetry]);

  // Real-time SSE Live Feed
  useEffect(() => {
    if (!isLive || viewMode !== "logs") return;
    const es = new EventSource(getApiUrl(`/api/logs/stream?environment=${environment}`), {
      withCredentials: true,
    });
    es.onmessage = (evt) => {
      try {
        const data = JSON.parse(evt.data);
        if (data?.type === "log" && data.log) {
          const incoming = mapApiLog(data.log);
          setLogs((prev) => {
            const without = prev.filter((item) => item.id !== incoming.id);
            return [incoming, ...without];
          });
          setSelectedLog((prev) => (prev?.id === incoming.id ? incoming : prev));
        }
      } catch {
        // Ignore heartbeat/malformed chunks
      }
    };
    return () => es.close();
  }, [environment, isLive, viewMode, mapApiLog]);

  const handleStatusUpdate = async (logId: string, newStatus: "open" | "resolved" | "ignored") => {
    setUpdatingStatusId(logId);
    try {
      const res = await fetch(getApiUrl(`/api/logs/${logId}/status`), {
        method: "PATCH",
        headers: { "Content-Type": "application/json" },
        credentials: "include",
        body: JSON.stringify({ status: newStatus }),
      });
      if (res.ok) {
        setLogs((prev) => prev.map((l) => (l.id === logId ? { ...l, status: newStatus } : l)));
        setSelectedLog((prev) => (prev?.id === logId ? { ...prev, status: newStatus } : prev));
        setBugNotice(`Error marked as ${newStatus}.`);
        setTimeout(() => setBugNotice(""), 3000);
      }
    } finally {
      setUpdatingStatusId(null);
    }
  };

  const handleRetentionCleanup = async () => {
    setCleaningLogs(true);
    try {
      const res = await fetch(getApiUrl("/api/logs/cleanup?dev_days=14&prod_days=30"), {
        method: "POST",
        credentials: "include",
      });
      if (res.ok) {
        const d = await res.json();
        setBugNotice(`Retention cleanup done: removed ${d.deleted_dev || 0} dev & ${d.deleted_prod || 0} prod old logs.`);
        setTimeout(() => setBugNotice(""), 4000);
        fetchTelemetry();
      }
    } finally {
      setCleaningLogs(false);
    }
  };

  const slowSpans = spans.filter((sp) => sp.duration_ms >= 250 || sp.status_code === 2);

  const filteredLogs = logs.filter((l) => {
    const matchesSearch =
      l.message.toLowerCase().includes(search.toLowerCase()) ||
      l.url.toLowerCase().includes(search.toLowerCase());
    const matchesLevel = levelFilter === "all" || l.level === levelFilter;
    return matchesSearch && matchesLevel;
  });

  const getLevelBadge = (level: string, code: number) => {
    switch (level) {
      case "error":
        return (
          <span className="text-[10px] font-bold px-2 py-0.5 rounded-full bg-rose-50 text-rose-700 border border-rose-200/80 uppercase font-mono">
            {code} ERROR
          </span>
        );
      case "warn":
        return (
          <span className="text-[10px] font-bold px-2 py-0.5 rounded-full bg-amber-50 text-amber-700 border border-amber-200/80 uppercase font-mono">
            {code} WARN
          </span>
        );
      case "info":
        return (
          <span className="text-[10px] font-bold px-2 py-0.5 rounded-full bg-emerald-50 text-emerald-700 border border-emerald-200/80 uppercase font-mono">
            {code} INFO
          </span>
        );
      default:
        return null;
    }
  };

  const copyStack = () => {
    if (selectedLog) {
      navigator.clipboard.writeText(selectedLog.stack);
      setCopied(true);
      setTimeout(() => setCopied(false), 2000);
    }
  };

  const handleCreateBug = async (log: LogEntry) => {
    setCreatingBugId(log.id);
    setBugNotice("");
    try {
      const res = await fetch(getApiUrl("/api/bugs/from-source"), {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        credentials: "include",
        body: JSON.stringify({
          source_type: "error",
          source_id: log.id,
          environment,
        }),
      });
      if (res.ok) {
        const data = await res.json();
        setBugNotice(
          environment === "development"
            ? `Pre-deploy bug logged: ${data?.bug?.title || log.message.slice(0, 60)}`
            : `Production bug ticket created: ${data?.bug?.title || log.message.slice(0, 60)}`
        );
      } else {
        const err = await res.json().catch(() => ({}));
        setBugNotice(err.detail || "Could not create bug ticket for this log.");
      }
    } catch {
      setBugNotice("Network error while creating bug ticket.");
    } finally {
      setCreatingBugId(null);
      setTimeout(() => setBugNotice(""), 4000);
    }
  };

  return (
    <div className="flex flex-col h-[calc(100vh-8.5rem)] font-sans max-w-[1440px] mx-auto pb-4">
      {/* Header — Matching Reference 02_Live_Dev_Logs */}
      <div className="shrink-0 flex flex-col sm:flex-row sm:items-center justify-between gap-3 pb-3 mb-3">
        <div className="flex flex-wrap items-center gap-2.5">
          <h1 className="text-2xl sm:text-3xl font-extrabold tracking-tight text-[#111214]">
            {environment === "development" ? "Live Dev Logs" : "Production Logs"}
          </h1>
          <button
            type="button"
            onClick={() => setIsLive((v) => !v)}
            className={`inline-flex items-center gap-1.5 px-2.5 py-0.5 rounded-full text-[11px] font-bold border cursor-pointer ${
              isLive
                ? "bg-emerald-50 text-emerald-700 border-emerald-200"
                : "bg-slate-100 text-slate-600 border-slate-200"
            }`}
          >
            <span className={`w-1.5 h-1.5 rounded-full ${isLive ? "bg-emerald-500 animate-pulse" : "bg-slate-400"}`} />
            {isLive ? "SSE connected" : "Paused"}
          </button>
        </div>

        <div className="flex items-center gap-2 flex-wrap">
          <div className="flex bg-[#F1F5F9] p-1 rounded-xl border border-slate-200 text-xs font-bold">
            <button
              onClick={() => setEnvironment("development")}
              className={`px-3 py-1.5 rounded-lg transition-all cursor-pointer ${
                environment === "development" ? "bg-[#111214] text-white shadow-xs" : "text-slate-600 hover:text-[#111214]"
              }`}
            >
              Development
            </button>
            <button
              onClick={() => setEnvironment("production")}
              className={`px-3 py-1.5 rounded-lg transition-all cursor-pointer ${
                environment === "production" ? "bg-[#111214] text-white shadow-xs" : "text-slate-600 hover:text-[#111214]"
              }`}
            >
              Production
            </button>
          </div>
          <button
            type="button"
            onClick={() => setIsLive((v) => !v)}
            className="px-3 py-1.5 rounded-xl bg-white border border-slate-200 hover:bg-slate-50 text-xs font-bold text-[#111214] cursor-pointer"
          >
            {isLive ? "Pause" : "Resume"}
          </button>
          <button
            type="button"
            onClick={handleRetentionCleanup}
            disabled={cleaningLogs}
            className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-xl bg-white border border-slate-200 hover:bg-slate-50 text-xs font-bold text-[#111214] cursor-pointer disabled:opacity-50"
          >
            <Trash2 size={12} />
            {cleaningLogs ? "Cleaning..." : "Clean Old Logs"}
          </button>
        </div>
      </div>

      {/* Violet Underline Tabs */}
      <div className="shrink-0 flex items-center gap-6 border-b border-slate-200 mb-4 text-[13px] font-bold">
        <button
          onClick={() => setViewMode("logs")}
          className={`pb-2.5 border-b-2 transition cursor-pointer ${
            viewMode === "logs"
              ? "border-violet-600 text-violet-700"
              : "border-transparent text-slate-500 hover:text-[#111214]"
          }`}
        >
          Live Feed ({logs.length})
        </button>
        <button
          onClick={() => setViewMode("slow")}
          className={`pb-2.5 border-b-2 transition inline-flex items-center gap-1.5 cursor-pointer ${
            viewMode === "slow"
              ? "border-violet-600 text-violet-700"
              : "border-transparent text-slate-500 hover:text-[#111214]"
          }`}
        >
          <Clock size={13} />
          Slow API Calls ({slowSpans.length})
        </button>
        <button
          onClick={() => setViewMode("traces")}
          className={`pb-2.5 border-b-2 transition inline-flex items-center gap-1.5 cursor-pointer ${
            viewMode === "traces"
              ? "border-violet-600 text-violet-700"
              : "border-transparent text-slate-500 hover:text-[#111214]"
          }`}
        >
          <Activity size={13} />
          OTLP Spans ({spans.length})
        </button>
      </div>

      {bugNotice && (
        <div className="mb-3 p-3 bg-emerald-50 border border-emerald-200 rounded-xl text-emerald-800 text-xs font-semibold flex items-center gap-2 shrink-0">
          <Check size={14} className="text-emerald-600 shrink-0" />
          <span>{bugNotice}</span>
        </div>
      )}

      {/* Toolbar */}
      <div className="flex flex-col sm:flex-row gap-3 mb-4 shrink-0">
        <div className="flex-1 relative">
          <Search size={16} className="absolute left-3.5 top-1/2 -translate-y-1/2 text-slate-400" />
          <input
            type="text"
            placeholder="Search logs by error string, route, or stacktrace..."
            value={search}
            onChange={(e) => setSearch(e.target.value)}
            className="w-full bg-white border border-slate-200/90 text-[#0A2540] text-[13px] rounded-xl pl-10 pr-3.5 py-2.5 outline-none focus:border-[#111214] focus:ring-2 focus:ring-[#111214]/15 font-medium transition shadow-xs"
          />
        </div>

        <div className="flex items-center gap-2 self-start sm:self-auto flex-wrap">
          <div className="flex bg-[#FAFBFD] p-1 rounded-xl border border-slate-200/90 text-xs font-semibold shadow-2xs">
            <button
              onClick={() => setViewMode("logs")}
              className={`px-3 py-1.5 rounded-lg transition-all cursor-pointer ${
                viewMode === "logs"
                  ? "bg-white text-[#0A2540] font-bold shadow-xs border border-slate-200/60"
                  : "text-[#425466] hover:text-[#0A2540]"
              }`}
            >
              Logs ({logs.length})
            </button>
            <button
              onClick={() => setViewMode("slow")}
              className={`px-3 py-1.5 rounded-lg transition-all cursor-pointer inline-flex items-center gap-1.5 ${
                viewMode === "slow"
                  ? "bg-white text-amber-700 font-bold shadow-xs border border-slate-200/60"
                  : "text-[#425466] hover:text-[#0A2540]"
              }`}
            >
              <Clock size={12} />
              Slow API Calls ({slowSpans.length})
            </button>
            <button
              onClick={() => setViewMode("traces")}
              className={`px-3 py-1.5 rounded-lg transition-all cursor-pointer inline-flex items-center gap-1.5 ${
                viewMode === "traces"
                  ? "bg-white text-[#2563EB] font-bold shadow-xs border border-slate-200/60"
                  : "text-[#425466] hover:text-[#0A2540]"
              }`}
            >
              <Activity size={12} />
              OTLP Spans ({spans.length})
            </button>
          </div>

          {viewMode === "logs" && (
            <div className="flex bg-[#FAFBFD] p-1 rounded-xl border border-slate-200/90 text-xs font-semibold shadow-2xs">
              {["all", "error", "warn", "info"].map((lvl) => (
                <button
                  key={lvl}
                  onClick={() => setLevelFilter(lvl)}
                  className={`px-3 py-1.5 rounded-lg capitalize transition-all cursor-pointer ${
                    levelFilter === lvl
                      ? "bg-white text-[#0A2540] font-bold shadow-xs border border-slate-200/60"
                      : "text-[#425466] hover:text-[#0A2540]"
                  }`}
                >
                  {lvl}
                </button>
              ))}
            </div>
          )}
        </div>
      </div>

      {/* Advanced Filters Row */}
      {viewMode === "logs" && (
        <div className="flex flex-wrap items-center gap-2 mb-4 shrink-0 text-xs">
          <select
            value={statusFilter}
            onChange={(e) => setStatusFilter(e.target.value)}
            className="bg-white border border-slate-200/90 text-[#0A2540] rounded-xl px-3 py-1.5 font-semibold outline-none cursor-pointer"
          >
            <option value="all">Status: All</option>
            <option value="open">Unresolved (Open)</option>
            <option value="resolved">Resolved</option>
            <option value="ignored">Ignored</option>
          </select>

          <select
            value={timeRange}
            onChange={(e) => setTimeRange(e.target.value)}
            className="bg-white border border-slate-200/90 text-[#0A2540] rounded-xl px-3 py-1.5 font-semibold outline-none cursor-pointer"
          >
            <option value="all">Time: All</option>
            <option value="1h">Last 1h</option>
            <option value="24h">Last 24h</option>
            <option value="7d">Last 7d</option>
            <option value="30d">Last 30d</option>
          </select>

          <select
            value={statusCodeFilter}
            onChange={(e) => setStatusCodeFilter(e.target.value)}
            className="bg-white border border-slate-200/90 text-[#0A2540] rounded-xl px-3 py-1.5 font-semibold outline-none cursor-pointer"
          >
            <option value="all">Code: All</option>
            <option value="500">500</option>
            <option value="400">400</option>
            <option value="200">200</option>
          </select>

          <input
            type="text"
            value={branchFilter}
            onChange={(e) => setBranchFilter(e.target.value)}
            placeholder="Branch (e.g. main)"
            className="bg-white border border-slate-200/90 text-[#0A2540] rounded-xl px-3 py-1.5 font-mono text-[11.5px] w-36 outline-none"
          />

          <input
            type="text"
            value={serviceFilter}
            onChange={(e) => setServiceFilter(e.target.value)}
            placeholder="Service / Route..."
            className="bg-white border border-slate-200/90 text-[#0A2540] rounded-xl px-3 py-1.5 font-mono text-[11.5px] w-40 outline-none"
          />

          <button
            type="button"
            onClick={handleRetentionCleanup}
            disabled={cleaningLogs}
            className="ml-auto inline-flex items-center gap-1.5 px-3 py-1.5 rounded-xl bg-white border border-slate-200/90 hover:bg-slate-50 text-[#425466] hover:text-[#0A2540] font-bold cursor-pointer disabled:opacity-50"
            title="Delete dev logs older than 14 days and prod logs older than 30 days"
          >
            <Trash2 size={12} />
            {cleaningLogs ? "Cleaning..." : "Clean Old Logs"}
          </button>
        </div>
      )}

      {/* Live Log Volume Stacked Bar Chart — Matching Reference 02_Live_Dev_Logs */}
      {viewMode === "logs" && (
        <div className="shrink-0 bg-white border border-slate-200/80 rounded-2xl p-4 mb-4 shadow-[0_1px_3px_rgba(17,18,20,0.03)]">
          <div className="flex items-center justify-between mb-3">
            <h3 className="text-[13px] font-bold text-[#111214]">Live log volume</h3>
            <div className="flex items-center gap-3 text-[11px] font-semibold text-slate-600">
              <span className="inline-flex items-center gap-1.5">
                <span className="w-2 h-2 rounded-full bg-violet-400" /> Info
              </span>
              <span className="inline-flex items-center gap-1.5">
                <span className="w-2 h-2 rounded-full bg-amber-400" /> Warn
              </span>
              <span className="inline-flex items-center gap-1.5">
                <span className="w-2 h-2 rounded-full bg-rose-400" /> Error
              </span>
            </div>
          </div>
          {(() => {
            const slots = 24;
            const buckets = Array.from({ length: slots }, () => ({ info: 0, warn: 0, error: 0 }));
            filteredLogs.forEach((l) => {
              const dt = new Date(l.last_seen || l.timestamp || "");
              const idx = !isNaN(dt.getTime()) ? dt.getHours() : 12;
              const b = buckets[Math.min(slots - 1, Math.max(0, idx))];
              if (l.level === "info") b.info += 1;
              else if (l.level === "warn") b.warn += 1;
              else b.error += 1;
            });
            const maxTotal = Math.max(1, ...buckets.map((b) => b.info + b.warn + b.error));
            return (
              <div className="h-20 flex items-end gap-1 pt-2 px-1 border-b border-slate-100">
                {buckets.map((b, i) => {
                  const total = b.info + b.warn + b.error;
                  const hPct = total > 0 ? Math.max(16, Math.round((total / maxTotal) * 100)) : 6;
                  const errPct = total > 0 ? (b.error / total) * 100 : 0;
                  const warnPct = total > 0 ? (b.warn / total) * 100 : 0;
                  const infoPct = total > 0 ? (b.info / total) * 100 : 0;
                  return (
                    <div
                      key={i}
                      title={`${String(i).padStart(2, "0")}:00 — ${b.error} error, ${b.warn} warn, ${b.info} info`}
                      className="flex-1 flex flex-col justify-end h-full"
                    >
                      {total === 0 ? (
                        <div className="w-full rounded-t-xs bg-slate-100" style={{ height: `${hPct}%` }} />
                      ) : (
                        <div className="w-full flex flex-col rounded-t-xs overflow-hidden" style={{ height: `${hPct}%` }}>
                          {errPct > 0 && <div className="w-full bg-rose-400" style={{ height: `${errPct}%` }} />}
                          {warnPct > 0 && <div className="w-full bg-amber-400" style={{ height: `${warnPct}%` }} />}
                          {infoPct > 0 && <div className="w-full bg-violet-400" style={{ height: `${infoPct}%` }} />}
                        </div>
                      )}
                    </div>
                  );
                })}
              </div>
            );
          })()}
        </div>
      )}

      {/* Views */}
      {viewMode === "traces" || viewMode === "slow" ? (
        <div className="flex-1 bg-white border border-slate-200/80 rounded-2xl overflow-auto shadow-[0_4px_20px_rgba(10,37,64,0.03)]">
          {(viewMode === "slow" ? slowSpans : spans).length === 0 ? (
            <div className="p-10 text-center space-y-3">
              <p className="text-sm font-bold text-[#0A2540]">
                {viewMode === "slow"
                  ? `No Slow API Calls in ${environment}`
                  : `No OTLP Trace Spans in ${environment}`}
              </p>
              <p className="text-xs text-[#425466] max-w-lg mx-auto">
                Send OpenTelemetry traces tagged with{" "}
                <code className="px-1.5 py-0.5 bg-slate-100 rounded font-mono">
                  deployment.environment={environment}
                </code>{" "}
                to <code className="px-1.5 py-0.5 bg-slate-100 rounded font-mono">/v1/traces</code>.
              </p>
            </div>
          ) : (
            <table className="w-full text-left text-xs border-collapse">
              <thead className="bg-[#FAFBFD] border-b border-slate-200 text-[11px] font-mono uppercase text-slate-500">
                <tr>
                  <th className="py-3 px-4">Service</th>
                  <th className="py-3 px-4">Span Operation</th>
                  <th className="py-3 px-4">Trace ID</th>
                  <th className="py-3 px-4">Status</th>
                  <th className="py-3 px-4 text-right">Duration</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-100">
                {(viewMode === "slow" ? slowSpans : spans).map((sp) => (
                  <tr key={sp.id} className="hover:bg-slate-50/70">
                    <td className="py-3 px-4 font-bold text-[#0A2540]">{sp.service_name}</td>
                    <td className="py-3 px-4 font-mono text-[#0A2540]">{sp.span_name}</td>
                    <td className="py-3 px-4 font-mono text-slate-500">{sp.trace_id.slice(0, 16)}...</td>
                    <td className="py-3 px-4">
                      <span
                        className={`px-2 py-0.5 rounded-full text-[10px] font-mono font-bold ${
                          sp.status_code === 2
                            ? "bg-rose-50 text-rose-700 border border-rose-200"
                            : "bg-emerald-50 text-emerald-700 border border-emerald-200"
                        }`}
                      >
                        {sp.status_code === 2 ? "ERROR" : "OK"}
                      </span>
                    </td>
                    <td className="py-3 px-4 text-right font-mono font-bold text-[#0A2540]">
                      {sp.duration_ms.toFixed(2)} ms
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          )}
        </div>
      ) : (
        <div className="flex flex-1 gap-5 overflow-hidden">
          {/* Log Stream List */}
          <div
            className={`flex flex-col border border-slate-200/80 bg-white rounded-2xl overflow-hidden shadow-[0_4px_20px_rgba(10,37,64,0.03)] transition-all duration-200 ${
              selectedLog ? "w-full lg:w-1/2" : "w-full"
            }`}
          >
            <div className="p-3.5 bg-[#FAFBFD] border-b border-slate-200/80 flex justify-between items-center text-[11px] font-bold text-[#425466] uppercase tracking-wider">
              <span>
                {environment} Events ({filteredLogs.length})
              </span>
              <button
                type="button"
                onClick={() => setIsLive((v) => !v)}
                className={`flex items-center gap-1.5 font-semibold cursor-pointer ${
                  isLive ? "text-emerald-600" : "text-slate-400"
                }`}
                title="Toggle real-time SSE stream"
              >
                <span className={`w-1.5 h-1.5 rounded-full ${isLive ? "bg-emerald-500 animate-pulse" : "bg-slate-300"}`}></span>
                {isLive ? "Live Feed (SSE)" : "Stream Paused"}
              </button>
            </div>

            <div className="flex-1 overflow-y-auto divide-y divide-slate-100">
              {filteredLogs.length === 0 ? (
                <div className="p-10 text-center text-xs text-[#425466]">
                  No {environment} error logs recorded yet.
                </div>
              ) : (
                filteredLogs.map((log) => (
                  <div
                    key={log.id}
                    onClick={() => setSelectedLog(log)}
                    className={`p-4 cursor-pointer hover:bg-violet-50/40 transition-all ${
                      selectedLog?.id === log.id ? "bg-violet-50/70 border-l-4 border-l-violet-600" : ""
                    }`}
                  >
                    <div className="flex items-center justify-between gap-2 mb-1.5">
                      <div className="flex flex-wrap items-center gap-2">
                        {getLevelBadge(log.level, log.status_code)}
                        {(log.occurrence_count || 1) > 1 && (
                          <span className="text-[10px] font-bold px-2 py-0.5 rounded-full bg-[#111214] text-white font-mono">
                            ×{log.occurrence_count}
                          </span>
                        )}
                        <span className="text-[12px] font-mono font-bold text-[#0A2540]">{log.url}</span>
                      </div>
                      <span className="text-[11px] text-[#425466] font-mono">{log.timestamp}</span>
                    </div>

                    <p className="text-[13px] font-semibold text-[#0A2540] leading-snug line-clamp-1 font-mono">
                      {log.message}
                    </p>

                    <div className="flex flex-wrap items-center justify-between gap-2 mt-2 text-[11px] text-[#425466] font-mono">
                      <div className="flex flex-wrap items-center gap-2">
                        <span>Env: {log.environment || environment}</span>
                        {log.branch && (
                          <span className="px-1.5 py-0.5 rounded bg-slate-100 text-slate-700 text-[10px]">
                            {log.branch}
                          </span>
                        )}
                        {log.commit_sha && (
                          <span className="px-1.5 py-0.5 rounded bg-slate-100 text-slate-700 text-[10px]">
                            {log.commit_sha.slice(0, 7)}
                          </span>
                        )}
                        {log.status && log.status !== "open" && (
                          <span className="px-1.5 py-0.5 rounded bg-emerald-50 text-emerald-700 border border-emerald-200 text-[10px] uppercase">
                            {log.status}
                          </span>
                        )}
                      </div>
                      <button
                        type="button"
                        onClick={(e) => {
                          e.stopPropagation();
                          handleCreateBug(log);
                        }}
                        disabled={creatingBugId === log.id}
                        className="inline-flex items-center gap-1 px-2.5 py-1 rounded-lg bg-[#111214] hover:bg-slate-800 text-white text-[11px] font-sans font-bold cursor-pointer disabled:opacity-50"
                      >
                        <Bug size={11} />
                        {creatingBugId === log.id
                          ? "Creating..."
                          : environment === "development"
                          ? "Log as Bug"
                          : "Create Bug Ticket"}
                      </button>
                    </div>
                  </div>
                ))
              )}
            </div>
          </div>

          {/* Selected Log Detail Inspector */}
          {selectedLog && (
            <div className="hidden lg:flex flex-col w-1/2 border border-slate-200/80 bg-white rounded-2xl overflow-hidden shadow-[0_4px_20px_rgba(10,37,64,0.03)]">
              <div className="p-4 bg-[#FAFBFD] border-b border-slate-200/80 flex items-center justify-between">
                <div>
                  <h3 className="font-bold text-[14px] text-[#0A2540]">Event Details &amp; Stacktrace</h3>
                  <span className="text-[11px] font-mono text-[#425466]">{selectedLog.id}</span>
                </div>
                <div className="flex items-center gap-1.5 flex-wrap">
                  {selectedLog.status !== "resolved" && (
                    <button
                      type="button"
                      onClick={() => handleStatusUpdate(selectedLog.id, "resolved")}
                      disabled={updatingStatusId === selectedLog.id}
                      className="inline-flex items-center gap-1 px-2.5 py-1.5 rounded-lg bg-emerald-50 hover:bg-emerald-100 text-emerald-700 border border-emerald-200 text-xs font-bold cursor-pointer disabled:opacity-50"
                    >
                      <CheckCircle2 size={12} /> Resolve
                    </button>
                  )}
                  {selectedLog.status !== "ignored" && (
                    <button
                      type="button"
                      onClick={() => handleStatusUpdate(selectedLog.id, "ignored")}
                      disabled={updatingStatusId === selectedLog.id}
                      className="inline-flex items-center gap-1 px-2.5 py-1.5 rounded-lg bg-slate-100 hover:bg-slate-200 text-slate-700 border border-slate-200 text-xs font-bold cursor-pointer disabled:opacity-50"
                    >
                      <EyeOff size={12} /> Ignore
                    </button>
                  )}
                  {selectedLog.status && selectedLog.status !== "open" && (
                    <button
                      type="button"
                      onClick={() => handleStatusUpdate(selectedLog.id, "open")}
                      disabled={updatingStatusId === selectedLog.id}
                      className="inline-flex items-center gap-1 px-2.5 py-1.5 rounded-lg bg-amber-50 hover:bg-amber-100 text-amber-700 border border-amber-200 text-xs font-bold cursor-pointer disabled:opacity-50"
                    >
                      <RotateCcw size={12} /> Reopen
                    </button>
                  )}
                  <button
                    type="button"
                    onClick={() => handleCreateBug(selectedLog)}
                    disabled={creatingBugId === selectedLog.id}
                    className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-lg bg-[#111214] hover:bg-slate-800 text-white text-xs font-bold cursor-pointer disabled:opacity-50"
                  >
                    <Bug size={13} />
                    {environment === "development" ? "Log as Bug" : "Create Bug Ticket"}
                  </button>
                  <button
                    onClick={() => setSelectedLog(null)}
                    className="p-1.5 hover:bg-slate-200/70 rounded-lg text-slate-500 transition cursor-pointer"
                  >
                    <X size={16} />
                  </button>
                </div>
              </div>

              <div className="flex-1 overflow-y-auto p-6 space-y-4">
                <div>
                  <span className="text-[11px] font-bold text-[#425466] uppercase tracking-wider block mb-1.5">
                    Status &amp; Route
                  </span>
                  <div className="flex items-center gap-2">
                    {getLevelBadge(selectedLog.level, selectedLog.status_code)}
                    <code className="bg-[#FAFBFD] text-[#0A2540] border border-slate-200/80 px-2.5 py-1 rounded-md text-xs font-mono font-bold">
                      {selectedLog.url}
                    </code>
                  </div>
                </div>

                <div>
                  <span className="text-[11px] font-bold text-[#425466] uppercase tracking-wider block mb-1.5">
                    Message
                  </span>
                  <p className="text-[13px] font-bold text-[#0A2540] bg-[#FAFBFD] p-3.5 rounded-xl border border-slate-200/80 font-mono leading-relaxed">
                    {selectedLog.message}
                  </p>
                </div>

                <div>
                  <div className="flex items-center justify-between mb-1.5 gap-2">
                    <div className="flex items-center gap-2">
                      <span className="text-[11px] font-bold text-[#425466] uppercase tracking-wider block">
                        Stacktrace &amp; Debug Output
                      </span>
                      {selectedLog.resolved_stack && (
                        <div className="flex bg-slate-100 p-0.5 rounded-lg border border-slate-200 text-[10px] font-bold">
                          <button
                            type="button"
                            onClick={() => setShowRawStack(false)}
                            className={`px-2.5 py-0.5 rounded-md cursor-pointer ${
                              !showRawStack ? "bg-violet-100 text-violet-700" : "text-slate-600"
                            }`}
                          >
                            Original (Source-Mapped)
                          </button>
                          <button
                            type="button"
                            onClick={() => setShowRawStack(true)}
                            className={`px-2.5 py-0.5 rounded-md cursor-pointer ${
                              showRawStack ? "bg-white text-[#111214] shadow-2xs" : "text-slate-600"
                            }`}
                          >
                            Raw Minified
                          </button>
                        </div>
                      )}
                    </div>
                    <button
                      onClick={copyStack}
                      className="inline-flex items-center gap-1 text-[11px] font-bold text-[#111214] hover:underline cursor-pointer"
                    >
                      {copied ? <Check size={12} /> : <Copy size={12} />}
                      {copied ? "Copied" : "Copy Stack"}
                    </button>
                  </div>
                  <pre className="bg-[#0A2540] text-emerald-400 p-4 rounded-xl font-mono text-[11.5px] overflow-x-auto leading-relaxed border border-slate-800">
                    {selectedLog.resolved_stack && !showRawStack
                      ? selectedLog.resolved_stack
                      : selectedLog.stack}
                  </pre>
                </div>

                <div className="grid grid-cols-2 gap-4 pt-4 border-t border-slate-100 text-[12px]">
                  <div>
                    <span className="text-[#425466] block text-[10.5px] uppercase font-bold tracking-wider">
                      Environment
                    </span>
                    <strong className="text-[#0A2540] font-mono text-[13px] capitalize">
                      {selectedLog.environment || environment}
                    </strong>
                  </div>
                  <div>
                    <span className="text-[#425466] block text-[10.5px] uppercase font-bold tracking-wider">
                      Recorded At
                    </span>
                    <strong className="text-[#0A2540] text-[13px]">{selectedLog.timestamp}</strong>
                  </div>
                </div>
              </div>
            </div>
          )}
        </div>
      )}
    </div>
  );
}
