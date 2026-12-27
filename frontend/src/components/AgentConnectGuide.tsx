"use client";

import { useState } from "react";
import { Copy, Check, Eye, EyeOff, ChevronDown, ChevronUp, Terminal, Radio } from "lucide-react";

interface AgentConnectGuideProps {
  appName: string;
  devKey?: string;
  prodKey?: string;
  defaultEnvironment?: "development" | "production";
}

export default function AgentConnectGuide({
  appName,
  devKey = "",
  prodKey = "",
  defaultEnvironment = "development",
}: AgentConnectGuideProps) {
  const [env, setEnv] = useState<"development" | "production">(defaultEnvironment);
  const [sdkLang, setSdkLang] = useState<"python" | "node" | "go" | "java" | "php" | "csharp" | "curl">("python");
  const [showKey, setShowKey] = useState(false);
  const [openOtlp, setOpenOtlp] = useState(false);
  const [openAgent, setOpenAgent] = useState(false);
  const [copiedId, setCopiedId] = useState<string | null>(null);

  const activeKey = env === "development" ? devKey || prodKey : prodKey || devKey;
  const maskedKey = activeKey
    ? `${activeKey.slice(0, Math.min(7, activeKey.length))}${"•".repeat(12)}`
    : "No key generated yet";

  const apiBase =
    typeof window !== "undefined"
      ? window.location.origin.replace(":3000", ":5000")
      : "http://localhost:5000";

  const copyText = (text: string, id: string) => {
    navigator.clipboard.writeText(text);
    setCopiedId(id);
    setTimeout(() => setCopiedId(null), 1800);
  };

  const installCmd = `pip install requests psutil`;
  const runAgentCmd = `python agent/nexvora_agent.py --endpoint ${apiBase}/api/ingest/metrics --key $BREXAL_API_KEY --env ${env} --watch-port 8000 --watch-process uvicorn --log-file ./app.log`;

  const pythonMiddleware = `# 1. Install: pip install brexal
# 2. Add to .env: BREXAL_API_KEY=<copy key above>
import os, brexal
from fastapi import FastAPI

brexal.init(
    api_key=os.getenv("BREXAL_API_KEY"),
    endpoint="${apiBase}",
    environment="${env}",
    release="1.0.0",
)

app = FastAPI()
app.add_middleware(brexal.BrexalMiddleware)`;

  const nodeMiddleware = `// 1. Install: npm install brexal-node
// 2. Add to .env: BREXAL_API_KEY=<copy key above>
const brexal = require("brexal-node");
const express = require("express");

brexal.init({
  apiKey: process.env.BREXAL_API_KEY,
  endpoint: "${apiBase}",
  environment: "${env}",
  release: "1.0.0",
});

const app = express();
app.use(brexal.expressRequestMiddleware());
app.use(brexal.expressErrorHandler());`;

  const goSnippet = `req, _ := http.NewRequest("POST", "${apiBase}/api/ingest/error", bytes.NewBuffer(body))
req.Header.Set("Content-Type", "application/json")
req.Header.Set("X-Nexvora-Key", os.Getenv("BREXAL_API_KEY"))
http.DefaultClient.Do(req)`;

  const javaSnippet = `HttpRequest request = HttpRequest.newBuilder()
    .uri(URI.create("${apiBase}/api/ingest/error"))
    .header("Content-Type", "application/json")
    .header("X-Nexvora-Key", System.getenv("BREXAL_API_KEY"))
    .POST(HttpRequest.BodyPublishers.ofString(json))
    .build();`;

  const phpSnippet = `curl_setopt($ch, CURLOPT_HTTPHEADER, [
    "Content-Type: application/json",
    "X-Nexvora-Key: " . getenv("BREXAL_API_KEY"),
]);`;

  const csharpSnippet = `http.DefaultRequestHeaders.Add("X-Nexvora-Key", Environment.GetEnvironmentVariable("BREXAL_API_KEY"));
await http.PostAsJsonAsync("${apiBase}/api/ingest/error", payload);`;

  const curlSnippet = `curl -X POST "${apiBase}/api/ingest/error" \\
  -H "Content-Type: application/json" \\
  -H "X-Nexvora-Key: $BREXAL_API_KEY" \\
  -d '{"level":"ERROR","message":"Test error from ${appName || "myapp"}","environment":"${env}"}'`;

  const otlpEnv = `OTEL_EXPORTER_OTLP_ENDPOINT=${apiBase}
OTEL_EXPORTER_OTLP_HEADERS=X-Nexvora-Key=$BREXAL_API_KEY
OTEL_RESOURCE_ATTRIBUTES=service.name=${appName || "myapp"},deployment.environment=${env}`;

  const sdkOptions: { id: typeof sdkLang; label: string; code: string }[] = [
    { id: "python", label: "Python", code: pythonMiddleware },
    { id: "node", label: "Node.js", code: nodeMiddleware },
    { id: "go", label: "Go", code: goSnippet },
    { id: "java", label: "Java", code: javaSnippet },
    { id: "php", label: "PHP", code: phpSnippet },
    { id: "csharp", label: "C#", code: csharpSnippet },
    { id: "curl", label: "cURL", code: curlSnippet },
  ];
  const activeSdk = sdkOptions.find((o) => o.id === sdkLang) || sdkOptions[0];

  return (
    <div className="space-y-4 font-sans">
      {/* Environment Switch */}
      <div className="inline-flex bg-slate-100 p-1 rounded-xl border border-slate-200 text-[11.5px] font-bold">
        <button
          type="button"
          onClick={() => setEnv("development")}
          className={`px-3.5 py-1 rounded-lg cursor-pointer transition-all ${
            env === "development" ? "bg-[#111214] text-white shadow-2xs" : "text-slate-600 hover:text-[#111214]"
          }`}
        >
          Development
        </button>
        <button
          type="button"
          onClick={() => setEnv("production")}
          className={`px-3.5 py-1 rounded-lg cursor-pointer transition-all ${
            env === "production" ? "bg-[#111214] text-white shadow-2xs" : "text-slate-600 hover:text-[#111214]"
          }`}
        >
          Production
        </button>
      </div>

      {/* Masked API Key Row */}
      <div>
        <div className="text-[12px] font-bold text-[#111214] mb-1.5">
          {env === "development" ? "Development" : "Production"} API key
        </div>
        <div className="flex items-center gap-2 bg-[#F8FAFC] border border-slate-200 rounded-xl px-3.5 py-2.5">
          <code className="flex-1 text-xs font-mono font-semibold text-[#111214] truncate">
            {showKey ? activeKey || "No key generated yet" : maskedKey}
          </code>
          {activeKey && (
            <>
              <button
                type="button"
                onClick={() => setShowKey((v) => !v)}
                className="p-1 text-slate-400 hover:text-[#111214] cursor-pointer"
                aria-label={showKey ? "Hide API key" : "Show API key"}
              >
                {showKey ? <EyeOff size={14} /> : <Eye size={14} />}
              </button>
              <button
                type="button"
                onClick={() => copyText(activeKey, "key")}
                className="inline-flex items-center gap-1 px-2.5 py-1 rounded-lg bg-white border border-slate-200 text-[11px] font-bold text-[#111214] hover:bg-slate-50 cursor-pointer shrink-0"
              >
                {copiedId === "key" ? <Check size={12} className="text-emerald-600" /> : <Copy size={12} />}
                {copiedId === "key" ? "Copied" : "Copy"}
              </button>
            </>
          )}
        </div>
      </div>

      {/* Install an SDK */}
      <div className="space-y-2">
        <div className="text-[12px] font-bold text-[#111214]">Install an SDK</div>

        <div className="flex items-center justify-between gap-2 bg-[#F8FAFC] border border-slate-200 rounded-xl px-3 py-2">
          <div className="flex items-center gap-2.5 min-w-0">
            <span className="px-2 py-0.5 rounded-md bg-violet-100 text-violet-700 text-[10.5px] font-bold shrink-0">
              PyPI
            </span>
            <code className="text-xs font-mono font-semibold text-[#111214] truncate">pip install brexal</code>
          </div>
          <button
            type="button"
            onClick={() => copyText("pip install brexal", "quick-py")}
            className="inline-flex items-center gap-1 px-2.5 py-1 rounded-lg bg-white border border-slate-200 text-[11px] font-bold text-[#111214] hover:bg-slate-50 cursor-pointer shrink-0"
          >
            {copiedId === "quick-py" ? <Check size={11} className="text-emerald-600" /> : <Copy size={11} />}
            {copiedId === "quick-py" ? "Copied" : "Copy"}
          </button>
        </div>

        <div className="flex items-center justify-between gap-2 bg-[#F8FAFC] border border-slate-200 rounded-xl px-3 py-2">
          <div className="flex items-center gap-2.5 min-w-0">
            <span className="px-2 py-0.5 rounded-md bg-violet-100 text-violet-700 text-[10.5px] font-bold shrink-0">
              npm
            </span>
            <code className="text-xs font-mono font-semibold text-[#111214] truncate">npm install brexal-node</code>
          </div>
          <button
            type="button"
            onClick={() => copyText("npm install brexal-node", "quick-node")}
            className="inline-flex items-center gap-1 px-2.5 py-1 rounded-lg bg-white border border-slate-200 text-[11px] font-bold text-[#111214] hover:bg-slate-50 cursor-pointer shrink-0"
          >
            {copiedId === "quick-node" ? <Check size={11} className="text-emerald-600" /> : <Copy size={11} />}
            {copiedId === "quick-node" ? "Copied" : "Copy"}
          </button>
        </div>
      </div>

      {/* Code Snippets */}
      <div className="space-y-2">
        <div className="text-[12px] font-bold text-[#111214]">Code snippets</div>
        <div className="flex flex-wrap gap-1.5">
          {sdkOptions.map((opt) => (
            <button
              key={opt.id}
              type="button"
              onClick={() => setSdkLang(opt.id)}
              className={`px-3 py-1 rounded-lg text-[11px] font-bold cursor-pointer transition-all ${
                sdkLang === opt.id
                  ? "bg-[#111214] text-white"
                  : "bg-white text-slate-600 border border-slate-200 hover:border-slate-300"
              }`}
            >
              {opt.label}
            </button>
          ))}
        </div>

        <div className="relative bg-[#F8FAFC] border border-slate-200 rounded-xl p-3.5">
          <button
            type="button"
            onClick={() => copyText(activeSdk.code, activeSdk.id)}
            className="absolute top-2.5 right-2.5 inline-flex items-center gap-1 px-2.5 py-1 rounded-lg bg-white border border-slate-200 text-[11px] font-bold text-[#111214] hover:bg-slate-50 cursor-pointer"
          >
            {copiedId === activeSdk.id ? <Check size={11} className="text-emerald-600" /> : <Copy size={11} />}
            {copiedId === activeSdk.id ? "Copied" : "Copy"}
          </button>
          <pre className="text-[11.5px] font-mono text-[#1E293B] overflow-x-auto whitespace-pre-wrap pr-16 leading-relaxed">
            {activeSdk.code}
          </pre>
        </div>
      </div>

      {/* Collapsible OTLP */}
      <div className="border border-slate-200 rounded-xl overflow-hidden">
        <button
          type="button"
          onClick={() => setOpenOtlp((v) => !v)}
          className="w-full px-3.5 py-2.5 flex items-center justify-between text-[12px] font-bold text-[#111214] bg-white hover:bg-slate-50 cursor-pointer"
        >
          <span className="flex items-center gap-2">
            <Radio size={13} className="text-violet-600" />
            OTLP environment variables
          </span>
          {openOtlp ? <ChevronUp size={15} className="text-slate-400" /> : <ChevronDown size={15} className="text-slate-400" />}
        </button>
        {openOtlp && (
          <div className="px-3.5 pb-3.5 pt-1 bg-[#F8FAFC] border-t border-slate-200 relative">
            <button
              type="button"
              onClick={() => copyText(otlpEnv, "otlp")}
              className="absolute top-2.5 right-2.5 inline-flex items-center gap-1 px-2 py-0.5 rounded-lg bg-white border border-slate-200 text-[10.5px] font-bold text-[#111214] cursor-pointer"
            >
              {copiedId === "otlp" ? <Check size={10} className="text-emerald-600" /> : <Copy size={10} />}
              {copiedId === "otlp" ? "Copied" : "Copy"}
            </button>
            <pre className="text-[11px] font-mono text-[#1E293B] whitespace-pre-wrap pr-14">{otlpEnv}</pre>
          </div>
        )}
      </div>

      {/* Collapsible Host Agent */}
      <div className="border border-slate-200 rounded-xl overflow-hidden">
        <button
          type="button"
          onClick={() => setOpenAgent((v) => !v)}
          className="w-full px-3.5 py-2.5 flex items-center justify-between text-[12px] font-bold text-[#111214] bg-white hover:bg-slate-50 cursor-pointer"
        >
          <span className="flex items-center gap-2">
            <Terminal size={13} className="text-violet-600" />
            Host Agent command (port, process &amp; log watch)
          </span>
          {openAgent ? <ChevronUp size={15} className="text-slate-400" /> : <ChevronDown size={15} className="text-slate-400" />}
        </button>
        {openAgent && (
          <div className="px-3.5 pb-3.5 pt-2 bg-[#F8FAFC] border-t border-slate-200 space-y-2">
            <code className="block text-[11px] font-mono text-violet-700">{installCmd}</code>
            <div className="flex items-start justify-between gap-2">
              <code className="text-[11px] font-mono text-[#1E293B] break-all">{runAgentCmd}</code>
              <button
                type="button"
                onClick={() => copyText(runAgentCmd, "run")}
                className="inline-flex items-center gap-1 px-2 py-0.5 rounded-lg bg-white border border-slate-200 text-[10.5px] font-bold text-[#111214] shrink-0 cursor-pointer"
              >
                {copiedId === "run" ? <Check size={10} className="text-emerald-600" /> : <Copy size={10} />}
                {copiedId === "run" ? "Copied" : "Copy"}
              </button>
            </div>
          </div>
        )}
      </div>
    </div>
  );
}
