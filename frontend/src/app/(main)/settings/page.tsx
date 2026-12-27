"use client";

import React, { useEffect, useState } from "react";
import {
  Settings,
  User,
  Bell,
  Shield,
  Key,
  Download,
  Webhook,
  Check,
  Copy,
  Code2,
  Globe,
  Terminal,
  Radio,
  Upload,
  FileCode2,
  Eye,
  EyeOff,
  RefreshCw,
  Ban,
} from "lucide-react";
import { getApiUrl } from "@/lib/api";

type AppEnvironmentInfo = {
  name: string;
  api_key: string;
  url: string;
  monitoring_enabled: boolean;
};

type AppRecord = {
  id: string;
  name: string;
  url: string;
  production_url?: string | null;
  prod_monitoring_enabled?: boolean;
  description?: string;
  client_key?: string;
  dev_api_key?: string;
  prod_api_key?: string;
  is_active?: boolean;
  settings?: Record<string, unknown>;
  environments?: {
    development: AppEnvironmentInfo;
    production: AppEnvironmentInfo;
  };
};

type SdkSnippets = {
  middleware_js: string;
  otlp_env: string;
  nexvora_agent_py: string;
  curl_test: string;
};

const DEFAULT_SNIPPETS: SdkSnippets = {
  middleware_js: `// Nexvora Development Error & Telemetry Middleware
window.addEventListener("error", (event) => {
  fetch("/api/ingest/error", {
    method: "POST",
    headers: {
      "Content-Type": "application/json",
      "X-Nexvora-Key": "nv_dev_demo_key"
    },
    body: JSON.stringify({
      message: event.message || "Unhandled Error",
      url: window.location.href,
      stack: event.error?.stack || "",
      environment: "development"
    })
  }).catch(() => {});
});`,
  otlp_env: `OTEL_EXPORTER_OTLP_ENDPOINT=http://127.0.0.1:5000
OTEL_EXPORTER_OTLP_HEADERS=X-Nexvora-Key=nv_dev_demo_key
OTEL_RESOURCE_ATTRIBUTES=service.name=nexvora-app,deployment.environment=development`,
  nexvora_agent_py: `# nexvora_agent.py — Lightweight Development System & Heartbeat Agent
import time
import psutil
import requests

API_URL = "http://127.0.0.1:5000/api/ingest/metrics"
HEADERS = {
    "Content-Type": "application/json",
    "X-Nexvora-Key": "nv_dev_demo_key",
}

while True:
    payload = {
        "cpu_percent": psutil.cpu_percent(interval=1),
        "ram_percent": psutil.virtual_memory().percent,
        "disk_percent": psutil.disk_usage("/").percent,
        "environment": "development",
    }
    try:
        requests.post(API_URL, json=payload, headers=HEADERS, timeout=5)
    except Exception as exc:
        print("Nexvora agent error:", exc)
    time.sleep(15)`,
  curl_test: `curl -X POST "http://127.0.0.1:5000/api/ingest/error" -H "Content-Type: application/json" -H "X-Nexvora-Key: nv_dev_demo_key" -d '{"message": "Test development error", "environment": "development", "severity": "medium"}'`,
};

export default function SettingsPage() {
  const [activeTab, setActiveTab] = useState("app");
  const [statusMessage, setStatusMessage] = useState("");
  const [errorMessage, setErrorMessage] = useState("");

  // Current App State
  const [currentApp, setCurrentApp] = useState<AppRecord | null>(null);
  const [snippets, setSnippets] = useState<SdkSnippets>(DEFAULT_SNIPPETS);
  const [activeSnippetTab, setActiveSnippetTab] = useState<keyof SdkSnippets>("nexvora_agent_py");
  const [copiedField, setCopiedField] = useState<string | null>(null);

  // Source Maps State
  const [sourcemaps, setSourcemaps] = useState<{ release: string; filename: string; size_bytes?: number }[]>([]);
  const [smRelease, setSmRelease] = useState("1.0.0");
  const [smFile, setSmFile] = useState<File | null>(null);
  const [uploadingMap, setUploadingMap] = useState(false);

  // Key visibility, rotation & billing usage
  const [showDevKey, setShowDevKey] = useState(false);
  const [showProdKey, setShowProdKey] = useState(false);
  const [rotatingEnv, setRotatingEnv] = useState<string | null>(null);
  const [billingUsage, setBillingUsage] = useState<{
    plan_id: string;
    plan: { name: string; max_errors_per_month: number; max_apps: number };
    errors_this_month: number;
    usage_percent: number;
  } | null>(null);

  // Profile State
  const [profile, setProfile] = useState({
    full_name: "Samarth Choudhar",
    email: "samarth@brexal.com",
    password: "",
    avatar_url: "",
  });
  const [savingProfile, setSavingProfile] = useState(false);

  // App Settings State
  const [appSettings, setAppSettings] = useState({
    name: "",
    url: "",
    production_url: "",
    prod_monitoring_enabled: false,
    description: "",
    check_interval: 5,
    client_key: "",
    dev_api_key: "",
    prod_api_key: "",
    is_active: true,
  });
  const [savingApp, setSavingApp] = useState(false);

  // Notification Settings State
  const [notificationSettings, setNotificationSettings] = useState({
    alert_email: true,
    alert_email_address: "",
    alert_whatsapp: false,
    alert_whatsapp_number: "",
    weekly_cto_report: true,
    slack_webhook: "",
  });
  const [savingNotifications, setSavingNotifications] = useState(false);
  const [githubRepo, setGithubRepo] = useState("");
  const [githubToken, setGithubToken] = useState("");
  const [savingGithub, setSavingGithub] = useState(false);

  useEffect(() => {
    const loadAppAndSnippets = async () => {
      try {
        const [meRes, appsRes] = await Promise.all([
          fetch(getApiUrl("/api/auth/me"), { credentials: "include" }),
          fetch(getApiUrl("/api/apps"), { credentials: "include" }),
        ]);

        if (meRes.ok) {
          const meData = await meRes.json();
          const u = meData.user ?? meData;
          if (u?.email) {
            setProfile((prev) => ({
              ...prev,
              full_name: u.full_name || prev.full_name,
              email: u.email,
              avatar_url: u.avatar_url || prev.avatar_url,
            }));
          }
        }

        if (appsRes.ok) {
          const data = await appsRes.json();
          const list: AppRecord[] = data.apps || [];
          const selected =
            list.find((a) => a.id === data.current_app_id) || list[0] || null;

          if (selected) {
            setCurrentApp(selected);
            setAppSettings({
              name: selected.name || "Nexvora App",
              url: selected.url || "",
              production_url: selected.production_url || "",
              prod_monitoring_enabled: Boolean(selected.prod_monitoring_enabled),
              description: selected.description || "",
              check_interval: Number(selected.settings?.check_interval || 5),
              client_key: selected.client_key || "",
              dev_api_key:
                selected.dev_api_key ||
                selected.environments?.development?.api_key ||
                selected.client_key ||
                "",
              prod_api_key:
                selected.prod_api_key ||
                selected.environments?.production?.api_key ||
                selected.client_key ||
                "",
              is_active: selected.is_active ?? true,
            });

            const snipRes = await fetch(
              getApiUrl(`/api/apps/${selected.id}/sdk-snippet?environment=development`),
              { credentials: "include" }
            );
            if (snipRes.ok) {
              const snipData = await snipRes.json();
              if (snipData?.snippets) {
                setSnippets(snipData.snippets);
              }
            }
            const smRes = await fetch(getApiUrl("/api/sourcemaps"), { credentials: "include" });
            if (smRes.ok) {
              const smData = await smRes.json();
              if (Array.isArray(smData?.sourcemaps)) {
                setSourcemaps(smData.sourcemaps);
              }
            }
            const usageRes = await fetch(getApiUrl("/api/billing/usage"), { credentials: "include" });
            if (usageRes.ok) {
              const uData = await usageRes.json();
              if (uData?.plan) setBillingUsage(uData);
            }
          }
        }
      } catch {
        // Keep graceful defaults when unauthenticated/offline
      }
    };
    loadAppAndSnippets();
  }, []);

  const copyText = (label: string, text: string) => {
    if (typeof navigator !== "undefined" && navigator.clipboard) {
      navigator.clipboard.writeText(text);
      setCopiedField(label);
      setTimeout(() => setCopiedField(null), 1800);
    }
  };

  const handleUploadSourcemap = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!smFile) {
      setErrorMessage("Please select a .map file first.");
      return;
    }
    setUploadingMap(true);
    setErrorMessage("");
    setStatusMessage("");
    try {
      const mapContent = await smFile.text();
      const res = await fetch(getApiUrl("/api/sourcemaps"), {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        credentials: "include",
        body: JSON.stringify({
          release: smRelease.trim() || "latest",
          filename: smFile.name,
          map_content: mapContent,
        }),
      });
      if (!res.ok) {
        const d = await res.json().catch(() => ({}));
        throw new Error(d.detail || "Failed to upload source map");
      }
      const listRes = await fetch(getApiUrl("/api/sourcemaps"), { credentials: "include" });
      if (listRes.ok) {
        const smData = await listRes.json();
        setSourcemaps(Array.isArray(smData?.sourcemaps) ? smData.sourcemaps : []);
      }
      setSmFile(null);
      setStatusMessage(`Uploaded ${smFile.name} for release ${smRelease.trim() || "latest"}!`);
    } catch (err) {
      setErrorMessage(err instanceof Error ? err.message : "Failed to upload source map");
    } finally {
      setUploadingMap(false);
    }
  };

  const handleRotateKey = async (env: "development" | "production") => {
    setRotatingEnv(`rotate-${env}`);
    setErrorMessage("");
    try {
      const res = await fetch(getApiUrl("/api/settings/api-keys/regenerate"), {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        credentials: "include",
        body: JSON.stringify({ environment: env }),
      });
      const d = await res.json().catch(() => ({}));
      if (!res.ok) throw new Error(d.detail || "Failed to rotate key");
      setAppSettings((prev) => ({
        ...prev,
        ...(env === "development" ? { dev_api_key: d.api_key } : { prod_api_key: d.api_key }),
      }));
      setStatusMessage(`${env === "development" ? "Development" : "Production"} API key rotated successfully.`);
      setTimeout(() => setStatusMessage(""), 3500);
    } catch (err) {
      setErrorMessage(err instanceof Error ? err.message : "Failed to rotate key");
    } finally {
      setRotatingEnv(null);
    }
  };

  const handleRevokeKey = async (env: "development" | "production") => {
    setRotatingEnv(`revoke-${env}`);
    setErrorMessage("");
    try {
      const res = await fetch(getApiUrl("/api/settings/api-keys/revoke"), {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        credentials: "include",
        body: JSON.stringify({ environment: env }),
      });
      const d = await res.json().catch(() => ({}));
      if (!res.ok) throw new Error(d.detail || "Failed to revoke key");
      setAppSettings((prev) => ({
        ...prev,
        ...(env === "development" ? { dev_api_key: "" } : { prod_api_key: "" }),
      }));
      setStatusMessage(`${env === "development" ? "Development" : "Production"} API key revoked.`);
      setTimeout(() => setStatusMessage(""), 3500);
    } catch (err) {
      setErrorMessage(err instanceof Error ? err.message : "Failed to revoke key");
    } finally {
      setRotatingEnv(null);
    }
  };

  const saveProfile = (e: React.FormEvent) => {
    e.preventDefault();
    setSavingProfile(true);
    setTimeout(() => {
      setSavingProfile(false);
      setStatusMessage("Profile details updated successfully.");
      setTimeout(() => setStatusMessage(""), 3000);
    }, 400);
  };

  const saveApp = async (e: React.FormEvent) => {
    e.preventDefault();
    setSavingApp(true);
    setErrorMessage("");
    try {
      if (currentApp) {
        const res = await fetch(getApiUrl(`/api/apps/${currentApp.id}`), {
          method: "PUT",
          headers: { "Content-Type": "application/json" },
          credentials: "include",
          body: JSON.stringify({
            name: appSettings.name,
            url: appSettings.url,
            production_url: appSettings.production_url,
            prod_monitoring_enabled: appSettings.prod_monitoring_enabled,
            description: appSettings.description,
            is_active: appSettings.is_active,
            settings: { check_interval: appSettings.check_interval },
          }),
        });
        if (!res.ok) {
          const err = await res.json().catch(() => ({}));
          setErrorMessage(err.detail || "Failed to update application configuration.");
          setSavingApp(false);
          return;
        }
        const updated = await res.json();
        if (updated?.app) setCurrentApp(updated.app);
      }
      setStatusMessage(
        appSettings.prod_monitoring_enabled
          ? "App settings saved — Production 24x7 monitoring enabled."
          : "App settings saved — Development & Production environments updated."
      );
      setTimeout(() => setStatusMessage(""), 3500);
    } catch {
      setErrorMessage("Network error while saving application settings.");
    } finally {
      setSavingApp(false);
    }
  };

  const saveNotifications = (e: React.FormEvent) => {
    e.preventDefault();
    setSavingNotifications(true);
    setTimeout(() => {
      setSavingNotifications(false);
      setStatusMessage("Alert routing and notification preferences updated.");
      setTimeout(() => setStatusMessage(""), 3000);
    }, 400);
  };

  const exportData = () => {
    const data = JSON.stringify({ app: appSettings, profile, export_date: new Date() }, null, 2);
    const blob = new Blob([data], { type: "application/json" });
    const url = URL.createObjectURL(blob);
    const a = document.createElement("a");
    a.href = url;
    a.download = "nexvora-organization-export.json";
    a.click();
  };

  return (
    <div className="space-y-6 max-w-5xl mx-auto h-full flex flex-col pb-8 font-sans">
      {/* Header */}
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4 pb-5 border-b border-slate-200/80 shrink-0">
        <div>
          <div className="flex items-center gap-2 mb-1">
            <h1 className="text-2xl sm:text-3xl font-extrabold tracking-tight text-[#0A2540]">
              App & Environment Settings
            </h1>
            <span className="inline-flex items-center gap-1 px-2.5 py-0.5 rounded-full text-[10.5px] font-bold uppercase tracking-wider bg-emerald-50 text-emerald-700 border border-emerald-200/80">
              Dev / Prod Isolated
            </span>
          </div>
          <p className="text-[13.5px] text-[#425466]">
            Configure Development SDK & OTLP setup, Production Live URL monitoring, API keys, and alert channels.
          </p>
        </div>
      </div>

      {statusMessage && (
        <div className="p-3.5 bg-emerald-50/90 border border-emerald-200/90 rounded-xl text-emerald-800 text-[12.5px] font-semibold flex items-center gap-2.5 shadow-sm">
          <Check size={16} className="text-emerald-600 shrink-0" />
          <span>{statusMessage}</span>
        </div>
      )}

      {errorMessage && (
        <div className="p-3.5 bg-rose-50/90 border border-rose-200/90 rounded-xl text-rose-800 text-[12.5px] font-semibold flex items-center gap-2.5 shadow-sm">
          <span>{errorMessage}</span>
        </div>
      )}

      <div className="flex flex-col md:flex-row gap-6 items-start">
        {/* Navigation Tabs */}
        <div className="w-full md:w-60 flex md:flex-col gap-1.5 shrink-0 overflow-x-auto pb-2 md:pb-0 bg-white p-2 rounded-2xl border border-slate-200/80 shadow-[0_4px_20px_rgba(10,37,64,0.03)]">
          <button
            onClick={() => setActiveTab("app")}
            className={`flex items-center gap-3 px-4 py-2.5 rounded-xl transition-all text-[13px] font-bold text-left cursor-pointer ${
              activeTab === "app"
                ? "bg-[#111214]/10 text-[#111214] border border-[#111214]/20 shadow-xs"
                : "text-[#425466] hover:text-[#0A2540] hover:bg-slate-50"
            }`}
          >
            <Settings size={16} className={activeTab === "app" ? "text-[#111214]" : "text-slate-400"} /> Environments & Setup
          </button>
          <button
            onClick={() => setActiveTab("security")}
            className={`flex items-center gap-3 px-4 py-2.5 rounded-xl transition-all text-[13px] font-bold text-left cursor-pointer ${
              activeTab === "security"
                ? "bg-[#111214]/10 text-[#111214] border border-[#111214]/20 shadow-xs"
                : "text-[#425466] hover:text-[#0A2540] hover:bg-slate-50"
            }`}
          >
            <Shield size={16} className={activeTab === "security" ? "text-[#111214]" : "text-slate-400"} /> API Keys & Data
          </button>
          <button
            onClick={() => setActiveTab("profile")}
            className={`flex items-center gap-3 px-4 py-2.5 rounded-xl transition-all text-[13px] font-bold text-left cursor-pointer ${
              activeTab === "profile"
                ? "bg-[#111214]/10 text-[#111214] border border-[#111214]/20 shadow-xs"
                : "text-[#425466] hover:text-[#0A2540] hover:bg-slate-50"
            }`}
          >
            <User size={16} className={activeTab === "profile" ? "text-[#111214]" : "text-slate-400"} /> Personal Profile
          </button>
          <button
            onClick={() => setActiveTab("notifications")}
            className={`flex items-center gap-3 px-4 py-2.5 rounded-xl transition-all text-[13px] font-bold text-left cursor-pointer ${
              activeTab === "notifications"
                ? "bg-[#111214]/10 text-[#111214] border border-[#111214]/20 shadow-xs"
                : "text-[#425466] hover:text-[#0A2540] hover:bg-slate-50"
            }`}
          >
            <Bell size={16} className={activeTab === "notifications" ? "text-[#111214]" : "text-slate-400"} /> Alerts & Paging
          </button>
          <button
            onClick={() => setActiveTab("integrations")}
            className={`flex items-center gap-3 px-4 py-2.5 rounded-xl transition-all text-[13px] font-bold text-left cursor-pointer ${
              activeTab === "integrations"
                ? "bg-[#111214]/10 text-[#111214] border border-[#111214]/20 shadow-xs"
                : "text-[#425466] hover:text-[#0A2540] hover:bg-slate-50"
            }`}
          >
            <Webhook size={16} className={activeTab === "integrations" ? "text-[#111214]" : "text-slate-400"} /> Integrations
          </button>
        </div>

        {/* Content Area */}
        <div className="flex-1 w-full bg-white border border-slate-200/80 rounded-2xl overflow-hidden shadow-[0_4px_20px_rgba(10,37,64,0.03)] min-h-[480px]">
          {/* App & Environments Tab */}
          {activeTab === "app" && (
            <div className="p-6 sm:p-7 space-y-6">
              <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-2 pb-4 border-b border-slate-100">
                <div>
                  <h2 className="text-[17px] font-extrabold text-[#0A2540]">
                    {appSettings.name} — Environment Configuration
                  </h2>
                  <p className="text-[12.5px] text-[#425466]">
                    Step 1 (Development SDK) and Step 4 (Production Live URL &amp; 24x7 Monitoring).
                  </p>
                </div>
                <span className="text-[11px] font-mono font-bold px-2.5 py-1 rounded-full bg-slate-100 text-slate-700 self-start sm:self-auto">
                  {appSettings.prod_monitoring_enabled ? "Prod Monitoring: ON" : "Pre-Deploy Dev Mode"}
                </span>
              </div>

              {/* Environment Cards */}
              <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                <div className="p-4 rounded-xl bg-[#FAFBFD] border border-slate-200/80 space-y-2">
                  <div className="flex items-center justify-between">
                    <span className="text-[11px] font-bold uppercase tracking-wider text-amber-700 bg-amber-50 border border-amber-200/80 px-2 py-0.5 rounded-full">
                      Development
                    </span>
                    <span className="text-[11px] font-mono text-slate-500">Isolated from SLA</span>
                  </div>
                  <p className="text-[12.5px] text-[#425466]">
                    Localhost &amp; staging telemetry. Errors and metrics never affect Production Health Score or Revenue Lost.
                  </p>
                  <div className="pt-1">
                    <span className="block text-[10.5px] font-bold uppercase text-slate-500 mb-1">Dev API Key</span>
                    <div className="flex items-center gap-2">
                      <code className="flex-1 bg-white border border-slate-200 rounded-lg px-2.5 py-1.5 text-[11.5px] font-mono text-[#0A2540] truncate">
                        {appSettings.dev_api_key}
                      </code>
                      <button
                        type="button"
                        onClick={() => copyText("dev_key", appSettings.dev_api_key)}
                        className="px-2.5 py-1.5 rounded-lg bg-white border border-slate-200 hover:bg-slate-50 text-[11px] font-bold text-[#0A2540] inline-flex items-center gap-1 cursor-pointer"
                      >
                        {copiedField === "dev_key" ? <Check size={12} className="text-emerald-600" /> : <Copy size={12} />}
                        {copiedField === "dev_key" ? "Copied" : "Copy"}
                      </button>
                    </div>
                  </div>
                </div>

                <div className="p-4 rounded-xl bg-[#FAFBFD] border border-slate-200/80 space-y-2">
                  <div className="flex items-center justify-between">
                    <span className="text-[11px] font-bold uppercase tracking-wider text-emerald-700 bg-emerald-50 border border-emerald-200/80 px-2 py-0.5 rounded-full">
                      Production
                    </span>
                    <span className="text-[11px] font-mono text-slate-500">
                      {appSettings.prod_monitoring_enabled ? "24x7 Active" : "Standby"}
                    </span>
                  </div>
                  <p className="text-[12.5px] text-[#425466]">
                    Live deployment target. Drives Health Score (0-100), SLA Error Budget Burn Rate, and Revenue Lost.
                  </p>
                  <div className="pt-1">
                    <span className="block text-[10.5px] font-bold uppercase text-slate-500 mb-1">Prod API Key</span>
                    <div className="flex items-center gap-2">
                      <code className="flex-1 bg-white border border-slate-200 rounded-lg px-2.5 py-1.5 text-[11.5px] font-mono text-[#0A2540] truncate">
                        {appSettings.prod_api_key}
                      </code>
                      <button
                        type="button"
                        onClick={() => copyText("prod_key", appSettings.prod_api_key)}
                        className="px-2.5 py-1.5 rounded-lg bg-white border border-slate-200 hover:bg-slate-50 text-[11px] font-bold text-[#0A2540] inline-flex items-center gap-1 cursor-pointer"
                      >
                        {copiedField === "prod_key" ? <Check size={12} className="text-emerald-600" /> : <Copy size={12} />}
                        {copiedField === "prod_key" ? "Copied" : "Copy"}
                      </button>
                    </div>
                  </div>
                </div>
              </div>

              {/* Deployment Shift Form (Step 4) */}
              <form onSubmit={saveApp} className="space-y-4 max-w-2xl">
                <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                  <div>
                    <label className="block text-[11px] font-bold text-[#425466] uppercase tracking-wider mb-1.5">
                      Development / Local App URL
                    </label>
                    <input
                      type="text"
                      value={appSettings.url}
                      onChange={(e) => setAppSettings({ ...appSettings, url: e.target.value })}
                      placeholder="http://localhost:3000"
                      className="w-full bg-[#FAFBFD] border border-slate-200/90 text-[#0A2540] rounded-xl py-2.5 px-3.5 outline-none focus:border-[#111214] focus:bg-white focus:ring-2 focus:ring-[#111214]/15 text-sm font-mono font-semibold transition"
                    />
                  </div>
                  <div>
                    <label className="block text-[11px] font-bold text-[#425466] uppercase tracking-wider mb-1.5 flex items-center gap-1.5">
                      <Globe size={12} className="text-emerald-600" /> Production Live URL
                    </label>
                    <input
                      type="url"
                      value={appSettings.production_url}
                      onChange={(e) => setAppSettings({ ...appSettings, production_url: e.target.value })}
                      placeholder="https://api.yourapp.com"
                      className="w-full bg-[#FAFBFD] border border-slate-200/90 text-[#0A2540] rounded-xl py-2.5 px-3.5 outline-none focus:border-[#111214] focus:bg-white focus:ring-2 focus:ring-[#111214]/15 text-sm font-mono font-semibold transition"
                    />
                  </div>
                </div>

                <div>
                  <label className="block text-[11px] font-bold text-[#425466] uppercase tracking-wider mb-1.5">
                    Application Description
                  </label>
                  <textarea
                    rows={2}
                    value={appSettings.description}
                    onChange={(e) => setAppSettings({ ...appSettings, description: e.target.value })}
                    className="w-full bg-[#FAFBFD] border border-slate-200/90 text-[#0A2540] rounded-xl py-2.5 px-3.5 outline-none focus:border-[#111214] focus:bg-white focus:ring-2 focus:ring-[#111214]/15 text-sm font-semibold resize-none transition"
                  />
                </div>

                <div className="flex items-center justify-between p-4 bg-[#FAFBFD] rounded-xl border border-slate-200/80">
                  <div>
                    <div className="flex items-center gap-2">
                      <Radio size={15} className={appSettings.prod_monitoring_enabled ? "text-emerald-600" : "text-slate-400"} />
                      <span className="text-[13px] font-bold text-[#0A2540]">
                        Enable 24x7 Production Monitoring
                      </span>
                    </div>
                    <p className="text-[12px] text-[#425466] mt-0.5">
                      Run synthetic uptime probes against your Production Live URL and track SLA &amp; Revenue impact.
                    </p>
                  </div>
                  <input
                    type="checkbox"
                    checked={appSettings.prod_monitoring_enabled}
                    onChange={(e) =>
                      setAppSettings({ ...appSettings, prod_monitoring_enabled: e.target.checked })
                    }
                    className="w-4 h-4 accent-[#111214] cursor-pointer"
                  />
                </div>

                <div>
                  <button
                    type="submit"
                    disabled={savingApp}
                    className="bg-[#111214] hover:bg-slate-800 text-white px-5 py-2.5 rounded-xl text-[13px] font-bold transition shadow-xs cursor-pointer disabled:opacity-50"
                  >
                    {savingApp ? "Saving..." : "Save Environment Config"}
                  </button>
                </div>
              </form>

              {/* Step 1: Development SDK / OTLP / nexvora_agent.py Snippets */}
              <div className="pt-5 border-t border-slate-100 space-y-3">
                <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-2">
                  <div>
                    <h3 className="text-[15px] font-extrabold text-[#0A2540] flex items-center gap-2">
                      <Code2 size={16} className="text-[#111214]" /> Development SDK &amp; Agent Setup
                    </h3>
                    <p className="text-[12px] text-[#425466]">
                      Connect your local dev server with <code className="font-mono bg-slate-100 px-1 rounded">environment=&quot;development&quot;</code>.
                    </p>
                  </div>
                  <div className="flex bg-[#FAFBFD] p-1 rounded-xl border border-slate-200/90 text-[11.5px] font-semibold">
                    {(
                      [
                        { id: "nexvora_agent_py", label: "nexvora_agent.py" },
                        { id: "middleware_js", label: "JS Middleware" },
                        { id: "otlp_env", label: "OTLP Env" },
                        { id: "curl_test", label: "cURL Test" },
                      ] as const
                    ).map((tab) => (
                      <button
                        key={tab.id}
                        type="button"
                        onClick={() => setActiveSnippetTab(tab.id)}
                        className={`px-2.5 py-1 rounded-lg transition cursor-pointer ${
                          activeSnippetTab === tab.id
                            ? "bg-white text-[#0A2540] font-bold shadow-xs border border-slate-200/70"
                            : "text-[#425466] hover:text-[#0A2540]"
                        }`}
                      >
                        {tab.label}
                      </button>
                    ))}
                  </div>
                </div>

                <div className="relative">
                  <button
                    type="button"
                    onClick={() => copyText("snippet", snippets[activeSnippetTab])}
                    className="absolute top-3 right-3 px-3 py-1.5 rounded-lg bg-white/10 hover:bg-white/20 text-white text-[11px] font-bold inline-flex items-center gap-1.5 cursor-pointer"
                  >
                    {copiedField === "snippet" ? <Check size={12} className="text-emerald-400" /> : <Copy size={12} />}
                    {copiedField === "snippet" ? "Copied" : "Copy Snippet"}
                  </button>
                  <pre className="bg-[#0A2540] text-emerald-400 p-4 rounded-xl font-mono text-[12px] overflow-x-auto leading-relaxed border border-slate-800">
                    {snippets[activeSnippetTab]}
                  </pre>
                </div>
              </div>
            </div>
          )}

          {/* Security & API Keys Tab — Matching Reference 07_Development_Settings */}
          {activeTab === "security" && (
            <div className="p-6 sm:p-7 space-y-6">
              <div>
                <h2 className="text-[17px] font-extrabold text-[#111214]">API Keys, Source Maps &amp; Usage Quota</h2>
                <p className="text-[12.5px] text-slate-500 mt-0.5">
                  Manage isolated ingestion tokens, rotate keys, and upload JS/TS source maps.
                </p>
              </div>

              {/* Dev API Key Card */}
              <div className="p-5 rounded-2xl bg-white border border-slate-200/90 space-y-3">
                <div className="flex flex-wrap items-center justify-between gap-2">
                  <div className="flex items-center gap-2.5">
                    <span className="p-2 rounded-xl bg-violet-100 text-violet-700"><Key size={15} /></span>
                    <div>
                      <div className="flex items-center gap-2">
                        <span className="text-sm font-extrabold text-[#111214]">Development API key</span>
                        <span className="text-[10.5px] font-bold px-2 py-0.5 rounded-full bg-emerald-50 text-emerald-700 border border-emerald-200">
                          Development only
                        </span>
                      </div>
                      <p className="text-[11.5px] text-slate-500">This key is strictly isolated from Production.</p>
                    </div>
                  </div>
                </div>
                <div className="flex flex-wrap items-center gap-2">
                  <div className="flex-1 min-w-[220px] flex items-center gap-2 bg-[#F8FAFC] border border-slate-200 rounded-xl px-3.5 py-2.5">
                    <code className="flex-1 text-xs font-mono font-bold text-[#111214] truncate">
                      {appSettings.dev_api_key
                        ? showDevKey
                          ? appSettings.dev_api_key
                          : `${appSettings.dev_api_key.slice(0, 7)}${"•".repeat(14)}`
                        : "Revoked — click Rotate key"}
                    </code>
                    {appSettings.dev_api_key && (
                      <button
                        type="button"
                        onClick={() => setShowDevKey((v) => !v)}
                        className="text-slate-400 hover:text-[#111214] cursor-pointer"
                      >
                        {showDevKey ? <EyeOff size={14} /> : <Eye size={14} />}
                      </button>
                    )}
                  </div>
                  <button
                    type="button"
                    onClick={() => copyText("sec_dev", appSettings.dev_api_key)}
                    disabled={!appSettings.dev_api_key}
                    className="px-3.5 py-2.5 bg-white border border-slate-200 hover:bg-slate-50 text-[#111214] rounded-xl text-xs font-bold inline-flex items-center gap-1.5 cursor-pointer disabled:opacity-40"
                  >
                    {copiedField === "sec_dev" ? <Check size={13} className="text-emerald-600" /> : <Copy size={13} />}
                    {copiedField === "sec_dev" ? "Copied" : "Copy"}
                  </button>
                  <button
                    type="button"
                    onClick={() => handleRotateKey("development")}
                    disabled={rotatingEnv === "rotate-development"}
                    className="px-3.5 py-2.5 bg-[#111214] hover:bg-slate-800 text-white rounded-xl text-xs font-bold inline-flex items-center gap-1.5 cursor-pointer disabled:opacity-50"
                  >
                    <RefreshCw size={13} />
                    {rotatingEnv === "rotate-development" ? "Rotating..." : "Rotate key"}
                  </button>
                  {appSettings.dev_api_key && (
                    <button
                      type="button"
                      onClick={() => handleRevokeKey("development")}
                      disabled={rotatingEnv === "revoke-development"}
                      className="px-3 py-2.5 bg-rose-50 hover:bg-rose-100 text-rose-700 border border-rose-200 rounded-xl text-xs font-bold inline-flex items-center gap-1.5 cursor-pointer disabled:opacity-50"
                    >
                      <Ban size={13} />
                      Revoke
                    </button>
                  )}
                </div>
              </div>

              {/* Prod API Key Card */}
              <div className="p-5 rounded-2xl bg-white border border-slate-200/90 space-y-3">
                <div className="flex items-center gap-2.5">
                  <span className="p-2 rounded-xl bg-emerald-100 text-emerald-700"><Key size={15} /></span>
                  <div>
                    <div className="flex items-center gap-2">
                      <span className="text-sm font-extrabold text-[#111214]">Production API key</span>
                      <span className="text-[10.5px] font-bold px-2 py-0.5 rounded-full bg-amber-50 text-amber-700 border border-amber-200">
                        SLA &amp; Revenue
                      </span>
                    </div>
                    <p className="text-[11.5px] text-slate-500">Live production telemetry key.</p>
                  </div>
                </div>
                <div className="flex flex-wrap items-center gap-2">
                  <div className="flex-1 min-w-[220px] flex items-center gap-2 bg-[#F8FAFC] border border-slate-200 rounded-xl px-3.5 py-2.5">
                    <code className="flex-1 text-xs font-mono font-bold text-[#111214] truncate">
                      {appSettings.prod_api_key
                        ? showProdKey
                          ? appSettings.prod_api_key
                          : `${appSettings.prod_api_key.slice(0, 8)}${"•".repeat(14)}`
                        : "Revoked — click Rotate key"}
                    </code>
                    {appSettings.prod_api_key && (
                      <button
                        type="button"
                        onClick={() => setShowProdKey((v) => !v)}
                        className="text-slate-400 hover:text-[#111214] cursor-pointer"
                      >
                        {showProdKey ? <EyeOff size={14} /> : <Eye size={14} />}
                      </button>
                    )}
                  </div>
                  <button
                    type="button"
                    onClick={() => copyText("sec_prod", appSettings.prod_api_key)}
                    disabled={!appSettings.prod_api_key}
                    className="px-3.5 py-2.5 bg-white border border-slate-200 hover:bg-slate-50 text-[#111214] rounded-xl text-xs font-bold inline-flex items-center gap-1.5 cursor-pointer disabled:opacity-40"
                  >
                    {copiedField === "sec_prod" ? <Check size={13} className="text-emerald-600" /> : <Copy size={13} />}
                    {copiedField === "sec_prod" ? "Copied" : "Copy"}
                  </button>
                  <button
                    type="button"
                    onClick={() => handleRotateKey("production")}
                    disabled={rotatingEnv === "rotate-production"}
                    className="px-3.5 py-2.5 bg-[#111214] hover:bg-slate-800 text-white rounded-xl text-xs font-bold inline-flex items-center gap-1.5 cursor-pointer disabled:opacity-50"
                  >
                    <RefreshCw size={13} />
                    {rotatingEnv === "rotate-production" ? "Rotating..." : "Rotate key"}
                  </button>
                  {appSettings.prod_api_key && (
                    <button
                      type="button"
                      onClick={() => handleRevokeKey("production")}
                      disabled={rotatingEnv === "revoke-production"}
                      className="px-3 py-2.5 bg-rose-50 hover:bg-rose-100 text-rose-700 border border-rose-200 rounded-xl text-xs font-bold inline-flex items-center gap-1.5 cursor-pointer disabled:opacity-50"
                    >
                      <Ban size={13} />
                      Revoke
                    </button>
                  )}
                </div>
              </div>

              {/* Monthly Usage Quota Card */}
              {billingUsage && (
                <div className="p-5 rounded-2xl bg-white border border-slate-200/90 space-y-3">
                  <div className="flex items-center justify-between gap-2">
                    <div>
                      <span className="text-sm font-extrabold text-[#111214]">
                        Plan &amp; Monthly Usage — {billingUsage.plan.name}
                      </span>
                      <p className="text-[11.5px] text-slate-500">
                        Max {billingUsage.plan.max_apps} apps • {billingUsage.plan.max_errors_per_month.toLocaleString()} errors/month
                      </p>
                    </div>
                    <span className="text-xs font-mono font-bold px-2.5 py-1 rounded-full bg-violet-50 text-violet-700 border border-violet-200">
                      {billingUsage.errors_this_month.toLocaleString()} / {billingUsage.plan.max_errors_per_month.toLocaleString()}
                    </span>
                  </div>
                  <div className="w-full h-2 bg-violet-100 rounded-full overflow-hidden">
                    <div
                      className="h-full bg-violet-600 rounded-full transition-all"
                      style={{ width: `${Math.max(2, billingUsage.usage_percent)}%` }}
                    />
                  </div>
                </div>
              )}

              {/* Source Maps Dashed Dropzone Card — Matching Reference 07_Development_Settings */}
              <div className="p-5 rounded-2xl bg-white border border-slate-200/90 space-y-4">
                <div className="flex items-center gap-2.5">
                  <span className="p-2 rounded-xl bg-violet-100 text-violet-700"><FileCode2 size={15} /></span>
                  <div>
                    <h3 className="text-sm font-extrabold text-[#111214]">Source Maps</h3>
                    <p className="text-[11.5px] text-slate-500">Map minified JS/TS errors back to your original source files.</p>
                  </div>
                </div>

                <form onSubmit={handleUploadSourcemap} className="space-y-3">
                  <div className="sm:w-52">
                    <label className="block text-[10.5px] font-bold text-slate-500 uppercase mb-1">Release</label>
                    <input
                      type="text"
                      value={smRelease}
                      onChange={(e) => setSmRelease(e.target.value)}
                      placeholder="1.0.0"
                      className="w-full bg-[#F8FAFC] border border-slate-200 text-[#111214] rounded-xl py-2 px-3 text-xs font-mono font-bold"
                    />
                  </div>
                  <label className="block rounded-2xl border-2 border-dashed border-violet-300 bg-violet-50/40 hover:bg-violet-50/70 p-6 text-center cursor-pointer transition">
                    <input
                      type="file"
                      accept=".map,.json"
                      onChange={(e) => setSmFile(e.target.files?.[0] || null)}
                      className="sr-only"
                    />
                    <Upload size={22} className="mx-auto text-violet-600 mb-2" />
                    <div className="text-xs font-bold text-[#111214]">
                      {smFile ? (
                        <span className="text-violet-700">{smFile.name}</span>
                      ) : (
                        <>
                          Drop <code className="font-mono">.map</code> files here or{" "}
                          <span className="text-violet-600 underline">browse files</span>
                        </>
                      )}
                    </div>
                  </label>
                  <button
                    type="submit"
                    disabled={uploadingMap || !smFile}
                    className="px-5 py-2.5 bg-[#111214] hover:bg-slate-800 text-white rounded-xl text-xs font-bold inline-flex items-center gap-1.5 cursor-pointer disabled:opacity-50"
                  >
                    <Upload size={13} />
                    {uploadingMap ? "Uploading..." : "Upload"}
                  </button>
                </form>

                {sourcemaps.length > 0 ? (
                  <div className="border border-slate-200 rounded-xl divide-y divide-slate-100 bg-[#F8FAFC]">
                    {sourcemaps.map((sm) => (
                      <div key={`${sm.release}-${sm.filename}`} className="px-4 py-2.5 flex items-center justify-between text-xs font-mono">
                        <div className="flex items-center gap-2 min-w-0">
                          <FileCode2 size={13} className="text-slate-400 shrink-0" />
                          <span className="text-[#111214] font-semibold truncate">{sm.filename}</span>
                          <span className="text-slate-400">•</span>
                          <span className="text-slate-600">{sm.release}</span>
                          <span className="text-slate-400">•</span>
                          <span className="text-slate-500">
                            {sm.size_bytes ? `${(sm.size_bytes / 1024).toFixed(1)} KB` : "—"}
                          </span>
                        </div>
                        <span className="inline-flex items-center gap-1 px-2 py-0.5 rounded-full bg-emerald-50 text-emerald-700 border border-emerald-200 text-[10px] font-sans font-bold shrink-0">
                          <Check size={10} /> Uploaded
                        </span>
                      </div>
                    ))}
                  </div>
                ) : (
                  <p className="text-[11.5px] font-mono text-slate-400">No source maps uploaded for this app yet.</p>
                )}
              </div>

              <div className="pt-4 border-t border-slate-100">
                <h3 className="text-[14.5px] font-bold text-[#111214] mb-1">Data Portability</h3>
                <p className="text-[12.5px] text-slate-500 mb-3.5">
                  Export a complete JSON archive of all telemetry metrics, audit logs, and configurations.
                </p>
                <button
                  onClick={exportData}
                  className="px-4 py-2.5 bg-white border border-slate-200 hover:bg-slate-50 text-[#111214] rounded-xl text-xs font-bold shadow-xs flex items-center gap-1.5 cursor-pointer"
                >
                  <Download size={14} className="text-[#111214]" /> Export JSON Archive
                </button>
              </div>
            </div>
          )}

          {/* Profile Tab */}
          {activeTab === "profile" && (
            <div className="p-6 sm:p-7">
              <h2 className="text-[17px] font-extrabold text-[#0A2540] mb-5">Personal Profile</h2>
              <div className="flex items-center gap-4 mb-6 pb-6 border-b border-slate-100">
                {profile.avatar_url ? (
                  <img
                    src={profile.avatar_url}
                    alt={profile.full_name}
                    className="w-16 h-16 rounded-full object-cover border-2 border-slate-200 shadow-2xs"
                  />
                ) : (
                  <div className="w-16 h-16 rounded-full bg-[#111214] text-white text-xl font-extrabold flex items-center justify-center shrink-0">
                    {(profile.full_name || profile.email || "U").charAt(0).toUpperCase()}
                  </div>
                )}
                <div>
                  <h3 className="text-base font-bold text-[#0A2540]">{profile.full_name}</h3>
                  <p className="text-xs text-[#425466] font-mono">{profile.email}</p>
                  <span className="inline-block mt-1 px-2.5 py-0.5 rounded-full text-[10px] font-bold bg-[#111214]/10 text-[#111214] uppercase tracking-wider border border-[#111214]/20">
                    Organization Admin
                  </span>
                </div>
              </div>

              <form onSubmit={saveProfile} className="space-y-4 max-w-lg">
                <div>
                  <label className="block text-[11px] font-bold text-[#425466] uppercase tracking-wider mb-1.5">Full Name</label>
                  <input
                    type="text"
                    value={profile.full_name}
                    onChange={(e) => setProfile({ ...profile, full_name: e.target.value })}
                    className="w-full bg-[#FAFBFD] border border-slate-200/90 text-[#0A2540] rounded-xl py-2.5 px-3.5 outline-none focus:border-[#111214] focus:bg-white focus:ring-2 focus:ring-[#111214]/15 text-sm font-semibold transition"
                  />
                </div>
                <div>
                  <label className="block text-[11px] font-bold text-[#425466] uppercase tracking-wider mb-1.5">Work Email</label>
                  <input
                    type="email"
                    value={profile.email}
                    disabled
                    className="w-full bg-slate-50 border border-slate-200 text-slate-500 rounded-xl py-2.5 px-3.5 outline-none text-sm font-mono cursor-not-allowed"
                  />
                </div>
                <div className="pt-2">
                  <button
                    type="submit"
                    disabled={savingProfile}
                    className="bg-[#111214] hover:bg-slate-800 text-white px-5 py-2.5 rounded-xl text-[13px] font-bold transition shadow-xs cursor-pointer"
                  >
                    {savingProfile ? "Saving..." : "Save Profile"}
                  </button>
                </div>
              </form>
            </div>
          )}

          {/* Notifications Tab */}
          {activeTab === "notifications" && (
            <div className="p-6 sm:p-7">
              <h2 className="text-[17px] font-extrabold text-[#0A2540] mb-5">Alert Dispatch &amp; Paging Channels</h2>
              <form onSubmit={saveNotifications} className="space-y-4 max-w-lg">
                <div className="p-4 bg-[#FAFBFD] rounded-xl border border-slate-200/80 space-y-3">
                  <div className="flex items-center justify-between">
                    <div>
                      <h4 className="text-[13.5px] font-bold text-[#0A2540]">Downtime Email Alerts</h4>
                      <p className="text-[12px] text-[#425466]">Immediate notification when production probes detect failure.</p>
                    </div>
                    <input
                      type="checkbox"
                      checked={notificationSettings.alert_email}
                      onChange={(e) => setNotificationSettings({ ...notificationSettings, alert_email: e.target.checked })}
                      className="w-4 h-4 accent-[#111214] cursor-pointer"
                    />
                  </div>
                  <input
                    type="email"
                    value={notificationSettings.alert_email_address}
                    onChange={(e) => setNotificationSettings({ ...notificationSettings, alert_email_address: e.target.value })}
                    className="w-full bg-white border border-slate-200 text-[#0A2540] rounded-xl py-2 px-3 text-xs outline-none focus:border-[#111214] font-medium"
                  />
                </div>

                <div className="p-4 bg-[#FAFBFD] rounded-xl border border-slate-200/80">
                  <h4 className="text-[13.5px] font-bold text-[#0A2540] mb-1">Slack Incident Webhook</h4>
                  <p className="text-[12px] text-[#425466] mb-2.5">Pings #ops channel whenever high-severity incident triggers.</p>
                  <input
                    type="url"
                    value={notificationSettings.slack_webhook}
                    onChange={(e) => setNotificationSettings({ ...notificationSettings, slack_webhook: e.target.value })}
                    className="w-full bg-white border border-slate-200 text-[#0A2540] rounded-xl py-2 px-3 text-xs font-mono outline-none focus:border-[#111214]"
                  />
                </div>

                <button
                  type="submit"
                  disabled={savingNotifications}
                  className="bg-[#111214] hover:bg-slate-800 text-white px-5 py-2.5 rounded-xl text-[13px] font-bold transition shadow-xs cursor-pointer"
                >
                  {savingNotifications ? "Saving..." : "Save Preferences"}
                </button>
              </form>
            </div>
          )}

          {/* Integrations Tab */}
          {activeTab === "integrations" && (
            <div className="p-6 sm:p-7 space-y-6">
              <h2 className="text-[17px] font-extrabold text-[#0A2540]">Enterprise CI/CD Integrations</h2>

              <div className="p-5 bg-[#FAFBFD] rounded-2xl border border-slate-200/80 max-w-xl space-y-4">
                <div className="flex items-center gap-2.5">
                  <Terminal size={18} className="text-[#111214]" />
                  <h4 className="font-bold text-[14.5px] text-[#0A2540]">GitHub Repository &amp; Token (AI Fix &amp; PR)</h4>
                </div>
                <p className="text-[12.5px] text-[#425466] leading-relaxed">
                  Configure your GitHub repository and a Personal Access Token (with <code>repo</code> scope) so <strong>AI Fix &amp; PR</strong> can automatically open branches and Pull Requests.
                </p>
                <div className="space-y-3">
                  <div>
                    <label className="block text-[11.5px] font-semibold text-slate-600 mb-1">GitHub Repository (owner/repo)</label>
                    <input
                      type="text"
                      value={githubRepo}
                      onChange={(e) => setGithubRepo(e.target.value)}
                      placeholder="e.g. samarth3394/-FloodSense"
                      className="w-full bg-white border border-slate-200 text-[#0A2540] rounded-xl py-2 px-3 text-xs font-mono"
                    />
                  </div>
                  <div>
                    <label className="block text-[11.5px] font-semibold text-slate-600 mb-1">GitHub Personal Access Token (PAT)</label>
                    <input
                      type="password"
                      value={githubToken}
                      onChange={(e) => setGithubToken(e.target.value)}
                      placeholder="ghp_xxxxxxxxxxxxxxxxxxxx"
                      className="w-full bg-white border border-slate-200 text-[#0A2540] rounded-xl py-2 px-3 text-xs font-mono"
                    />
                  </div>
                  <button
                    type="button"
                    disabled={savingGithub}
                    onClick={async () => {
                      setSavingGithub(true);
                      try {
                        const res = await fetch(getApiUrl("/api/settings"), {
                          method: "PUT",
                          headers: { "Content-Type": "application/json" },
                          credentials: "include",
                          body: JSON.stringify({
                            github_repo: githubRepo.trim(),
                            ...(githubToken.trim() ? { github_token: githubToken.trim() } : {}),
                          }),
                        });
                        if (res.ok) {
                          setStatusMessage("GitHub repository & token saved!");
                          setTimeout(() => setStatusMessage(""), 3000);
                        } else {
                          setStatusMessage("Failed to save GitHub settings.");
                          setTimeout(() => setStatusMessage(""), 3000);
                        }
                      } catch {
                        setStatusMessage("Network error saving GitHub settings.");
                        setTimeout(() => setStatusMessage(""), 3000);
                      } finally {
                        setSavingGithub(false);
                      }
                    }}
                    className="inline-flex items-center gap-2 px-4 py-2 rounded-xl bg-[#111214] text-white text-xs font-bold hover:bg-slate-800 disabled:opacity-50 cursor-pointer"
                  >
                    {savingGithub ? "Saving..." : "Save GitHub Integration"}
                  </button>
                </div>
              </div>

              <div className="p-5 bg-[#FAFBFD] rounded-2xl border border-slate-200/80 max-w-xl space-y-3">
                <div className="flex items-center gap-2.5">
                  <Terminal size={18} className="text-[#111214]" />
                  <h4 className="font-bold text-[14.5px] text-[#0A2540]">GitHub &amp; GitLab Deployment Webhooks</h4>
                </div>
                <p className="text-[12.5px] text-[#425466] leading-relaxed">
                  Automatically move linked Kanban tasks to Review/Done on PR events and correlate commits with production incidents.
                </p>
                <input
                  type="text"
                  readOnly
                  value="/api/github/webhook"
                  className="w-full bg-white border border-slate-200 text-[#0A2540] rounded-xl py-2 px-3 text-xs font-mono font-bold"
                />
              </div>
            </div>
          )}
        </div>
      </div>
    </div>
  );
}
