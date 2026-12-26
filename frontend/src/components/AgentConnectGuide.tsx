"use client";

import { useState } from "react";
import { Copy, Check, Key, Terminal, Code2, Radio } from "lucide-react";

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
  const [tab, setTab] = useState<"agent" | "middleware" | "otlp">("middleware");
  const [sdkLang, setSdkLang] = useState<"python" | "node" | "go" | "java" | "php" | "csharp" | "curl">("python");
  const [copiedId, setCopiedId] = useState<string | null>(null);

  const activeKey = env === "development" ? devKey || prodKey : prodKey || devKey;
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
  const runAgentCmd = `python agent/nexvora_agent.py --endpoint ${apiBase}/api/ingest/metrics --key ${activeKey} --env ${env} --watch-port 8000 --watch-process uvicorn --log-file ./app.log`;

  const pythonMiddleware = `# Install from PyPI
pip install brexal

import brexal
from fastapi import FastAPI

brexal.init(
    api_key="${activeKey}",
    endpoint="${apiBase}",
    environment="${env}",
    release="1.0.0",
)

app = FastAPI()
app.add_middleware(brexal.BrexalMiddleware)

# Optional: breadcrumbs & manual capture
brexal.add_breadcrumb("db", "Fetched user profile", {"table": "users"})
# brexal.capture_exception(err)`;

  const nodeMiddleware = `# Install from npm
npm install brexal-node

const brexal = require("brexal-node");
const express = require("express");

brexal.init({
  apiKey: "${activeKey}",
  endpoint: "${apiBase}",
  environment: "${env}",
  release: "1.0.0",
});

const app = express();
app.use(brexal.expressRequestMiddleware());
// ... your routes ...
app.use(brexal.expressErrorHandler());

// Optional: upload JS/TS source map for release
// await brexal.uploadSourceMap({ release: "1.0.0", filename: "app.js.map", mapContent });`;

  const goSnippet = `package main

import (
    "bytes"
    "encoding/json"
    "net/http"
)

func reportToBrexal(msg, route string) {
    body, _ := json.Marshal(map[string]any{
        "level":       "ERROR",
        "message":     msg,
        "url":         route,
        "environment": "${env}",
    })
    req, _ := http.NewRequest("POST", "${apiBase}/api/ingest/error", bytes.NewBuffer(body))
    req.Header.Set("Content-Type", "application/json")
    req.Header.Set("X-Nexvora-Key", "${activeKey}")
    http.DefaultClient.Do(req)
}`;

  const javaSnippet = `// Java 11+ (HttpClient)
HttpClient client = HttpClient.newHttpClient();
String json = "{\\"level\\":\\"ERROR\\",\\"message\\":\\"" + err.getMessage() + "\\",\\"url\\":\\"/api\\",\\"environment\\":\\"${env}\\"}";
HttpRequest request = HttpRequest.newBuilder()
    .uri(URI.create("${apiBase}/api/ingest/error"))
    .header("Content-Type", "application/json")
    .header("X-Nexvora-Key", "${activeKey}")
    .POST(HttpRequest.BodyPublishers.ofString(json))
    .build();
client.sendAsync(request, HttpResponse.BodyHandlers.discarding());`;

  const phpSnippet = `<?php
$ch = curl_init("${apiBase}/api/ingest/error");
curl_setopt($ch, CURLOPT_POST, true);
curl_setopt($ch, CURLOPT_HTTPHEADER, [
    "Content-Type: application/json",
    "X-Nexvora-Key: ${activeKey}",
]);
curl_setopt($ch, CURLOPT_POSTFIELDS, json_encode([
    "level" => "ERROR",
    "message" => $e->getMessage(),
    "url" => $_SERVER["REQUEST_URI"] ?? "/",
    "environment" => "${env}",
]));
curl_setopt($ch, CURLOPT_RETURNTRANSFER, true);
curl_exec($ch);
curl_close($ch);`;

  const csharpSnippet = `// C# (.NET)
using var http = new HttpClient();
http.DefaultRequestHeaders.Add("X-Nexvora-Key", "${activeKey}");
var payload = new {
    level = "ERROR",
    message = ex.Message,
    url = context.Request.Path.ToString(),
    environment = "${env}"
};
await http.PostAsJsonAsync("${apiBase}/api/ingest/error", payload);`;

  const curlSnippet = `curl -X POST "${apiBase}/api/ingest/error" \\
  -H "Content-Type: application/json" \\
  -H "X-Nexvora-Key: ${activeKey}" \\
  -d '{
    "level": "ERROR",
    "message": "Test error from ${appName || "myapp"}",
    "url": "/api/test",
    "environment": "${env}"
  }'`;

  const sdkOptions: { id: typeof sdkLang; label: string; title: string; code: string }[] = [
    { id: "python", label: "Python", title: "Python SDK (FastAPI / Flask / Django) — Live on PyPI", code: pythonMiddleware },
    { id: "node", label: "Node.js", title: "Node.js / TypeScript SDK (Express / Next.js)", code: nodeMiddleware },
    { id: "go", label: "Go", title: "Go (net/http)", code: goSnippet },
    { id: "java", label: "Java", title: "Java / Spring Boot (HttpClient)", code: javaSnippet },
    { id: "php", label: "PHP", title: "PHP / Laravel (cURL)", code: phpSnippet },
    { id: "csharp", label: "C# / .NET", title: "C# / ASP.NET Core (HttpClient)", code: csharpSnippet },
    { id: "curl", label: "cURL / Any", title: "Universal REST API (Any Language)", code: curlSnippet },
  ];
  const activeSdk = sdkOptions.find((o) => o.id === sdkLang) || sdkOptions[0];

  const otlpEnv = `OTEL_EXPORTER_OTLP_ENDPOINT=${apiBase}
OTEL_EXPORTER_OTLP_HEADERS=X-Nexvora-Key=${activeKey}
OTEL_RESOURCE_ATTRIBUTES=service.name=${appName || "myapp"},deployment.environment=${env}`;

  return (
    <div className="space-y-4 font-sans">
      {/* Environment Switch */}
      <div className="flex flex-wrap items-center justify-between gap-2">
        <div className="flex bg-slate-100 p-1 rounded-xl border border-slate-200 text-[11px] font-bold">
          <button
            type="button"
            onClick={() => setEnv("development")}
            className={`px-3 py-1 rounded-lg cursor-pointer transition-all ${
              env === "development" ? "bg-[#111214] text-white" : "text-slate-600 hover:text-[#111214]"
            }`}
          >
            Development
          </button>
          <button
            type="button"
            onClick={() => setEnv("production")}
            className={`px-3 py-1 rounded-lg cursor-pointer transition-all ${
              env === "production" ? "bg-[#111214] text-white" : "text-slate-600 hover:text-[#111214]"
            }`}
          >
            Production
          </button>
        </div>

        <div className="flex bg-slate-100 p-1 rounded-xl border border-slate-200 text-[11px] font-bold">
          <button
            type="button"
            onClick={() => setTab("agent")}
            className={`inline-flex items-center gap-1 px-2.5 py-1 rounded-lg cursor-pointer ${
              tab === "agent" ? "bg-white text-[#111214] shadow-2xs" : "text-slate-600"
            }`}
          >
            <Terminal size={12} />
            Host Agent
          </button>
          <button
            type="button"
            onClick={() => setTab("middleware")}
            className={`inline-flex items-center gap-1 px-2.5 py-1 rounded-lg cursor-pointer ${
              tab === "middleware" ? "bg-white text-[#111214] shadow-2xs" : "text-slate-600"
            }`}
          >
            <Code2 size={12} />
            Backend SDK
          </button>
          <button
            type="button"
            onClick={() => setTab("otlp")}
            className={`inline-flex items-center gap-1 px-2.5 py-1 rounded-lg cursor-pointer ${
              tab === "otlp" ? "bg-white text-[#111214] shadow-2xs" : "text-slate-600"
            }`}
          >
            <Radio size={12} />
            OTLP
          </button>
        </div>
      </div>

      {/* API Key Box */}
      <div className="p-3 rounded-xl bg-slate-50 border border-slate-200 flex items-center justify-between gap-3">
        <div className="min-w-0">
          <div className="flex items-center gap-1.5 text-[10.5px] font-bold text-slate-500 uppercase">
            <Key size={11} />
            {env === "development" ? "Development" : "Production"} Key (X-Nexvora-Key)
          </div>
          <div className="text-xs font-mono font-bold text-[#111214] truncate mt-0.5">
            {activeKey || "Create an app to generate your key"}
          </div>
        </div>
        {activeKey && (
          <button
            type="button"
            onClick={() => copyText(activeKey, "key")}
            className="inline-flex items-center gap-1 px-2.5 py-1.5 rounded-lg bg-white border border-slate-200 text-[11px] font-bold text-[#111214] hover:bg-slate-100 shrink-0 cursor-pointer"
          >
            {copiedId === "key" ? <Check size={12} /> : <Copy size={12} />}
            {copiedId === "key" ? "Copied" : "Copy"}
          </button>
        )}
      </div>

      {/* Quick Install Official SDKs */}
      <div className="grid grid-cols-1 sm:grid-cols-2 gap-2">
        <div className="p-2.5 rounded-xl bg-slate-50 border border-slate-200 flex items-center justify-between gap-2">
          <div className="min-w-0">
            <div className="text-[10px] font-bold text-slate-500 uppercase">Python SDK (PyPI)</div>
            <div className="text-[11.5px] font-mono font-bold text-[#111214] truncate">pip install brexal</div>
          </div>
          <button
            type="button"
            onClick={() => copyText("pip install brexal", "quick-py")}
            className="inline-flex items-center gap-1 px-2 py-1 rounded-lg bg-white border border-slate-200 text-[10.5px] font-bold text-[#111214] hover:bg-slate-100 shrink-0 cursor-pointer"
          >
            {copiedId === "quick-py" ? <Check size={11} /> : <Copy size={11} />}
            {copiedId === "quick-py" ? "Copied" : "Copy"}
          </button>
        </div>

        <div className="p-2.5 rounded-xl bg-slate-50 border border-slate-200 flex items-center justify-between gap-2">
          <div className="min-w-0">
            <div className="text-[10px] font-bold text-slate-500 uppercase">Node.js SDK (npm)</div>
            <div className="text-[11.5px] font-mono font-bold text-[#111214] truncate">npm install brexal-node</div>
          </div>
          <button
            type="button"
            onClick={() => copyText("npm install brexal-node", "quick-node")}
            className="inline-flex items-center gap-1 px-2 py-1 rounded-lg bg-white border border-slate-200 text-[10.5px] font-bold text-[#111214] hover:bg-slate-100 shrink-0 cursor-pointer"
          >
            {copiedId === "quick-node" ? <Check size={11} /> : <Copy size={11} />}
            {copiedId === "quick-node" ? "Copied" : "Copy"}
          </button>
        </div>
      </div>

      {/* Tab Content */}
      {tab === "agent" && (
        <div className="space-y-3">
          <div className="p-3.5 rounded-xl bg-[#111214] text-slate-100 text-[11.5px] font-mono space-y-2">
            <div className="flex items-center justify-between">
              <span className="text-slate-400">1. Install agent dependencies</span>
              <button
                type="button"
                onClick={() => copyText(installCmd, "install")}
                className="text-[10.5px] text-slate-300 hover:text-white inline-flex items-center gap-1 cursor-pointer"
              >
                {copiedId === "install" ? <Check size={11} /> : <Copy size={11} />}
                {copiedId === "install" ? "Copied" : "Copy"}
              </button>
            </div>
            <div className="text-emerald-300">{installCmd}</div>
          </div>

          <div className="p-3.5 rounded-xl bg-[#111214] text-slate-100 text-[11.5px] font-mono space-y-2">
            <div className="flex items-center justify-between">
              <span className="text-slate-400">2. Start BREXAL server agent on your backend host</span>
              <button
                type="button"
                onClick={() => copyText(runAgentCmd, "run")}
                className="text-[10.5px] text-slate-300 hover:text-white inline-flex items-center gap-1 cursor-pointer"
              >
                {copiedId === "run" ? <Check size={11} /> : <Copy size={11} />}
                {copiedId === "run" ? "Copied" : "Copy"}
              </button>
            </div>
            <div className="break-all text-slate-100">{runAgentCmd}</div>
          </div>
        </div>
      )}

      {tab === "middleware" && (
        <div className="space-y-3">
          <div className="flex flex-wrap gap-1.5">
            {sdkOptions.map((opt) => (
              <button
                key={opt.id}
                type="button"
                onClick={() => setSdkLang(opt.id)}
                className={`px-2.5 py-1 rounded-lg text-[11px] font-bold border cursor-pointer transition-all ${
                  sdkLang === opt.id
                    ? "bg-[#111214] text-white border-[#111214]"
                    : "bg-white text-slate-600 border-slate-200 hover:border-slate-300"
                }`}
              >
                {opt.label}
              </button>
            ))}
          </div>

          <div className="p-3.5 rounded-xl bg-[#111214] text-slate-100 text-[11.5px] font-mono">
            <div className="flex items-center justify-between mb-2 gap-2">
              <span className="text-slate-400">{activeSdk.title}</span>
              <button
                type="button"
                onClick={() => copyText(activeSdk.code, activeSdk.id)}
                className="text-[10.5px] text-slate-300 hover:text-white inline-flex items-center gap-1 cursor-pointer shrink-0"
              >
                {copiedId === activeSdk.id ? <Check size={11} /> : <Copy size={11} />}
                {copiedId === activeSdk.id ? "Copied" : "Copy"}
              </button>
            </div>
            <pre className="overflow-x-auto whitespace-pre-wrap">{activeSdk.code}</pre>
          </div>
        </div>
      )}

      {tab === "otlp" && (
        <div className="p-3.5 rounded-xl bg-[#111214] text-slate-100 text-[11.5px] font-mono">
          <div className="flex items-center justify-between mb-2">
            <span className="text-slate-400">OpenTelemetry Environment Variables (.env)</span>
            <button
              type="button"
              onClick={() => copyText(otlpEnv, "otlp")}
              className="text-[10.5px] text-slate-300 hover:text-white inline-flex items-center gap-1 cursor-pointer"
            >
              {copiedId === "otlp" ? <Check size={11} /> : <Copy size={11} />}
              {copiedId === "otlp" ? "Copied" : "Copy"}
            </button>
          </div>
          <pre className="overflow-x-auto whitespace-pre-wrap">{otlpEnv}</pre>
        </div>
      )}
    </div>
  );
}
