"use client";

import { useState } from "react";
import { Building2, GitBranch, ArrowRight, CheckCircle2, Rocket, Layers } from "lucide-react";
import { getApiUrl } from "@/lib/api";

interface WorkspaceSummary {
  id: string;
  name: string;
}

interface Step1SetupWizardProps {
  initialWorkspaces?: WorkspaceSummary[];
  onComplete: () => void;
}

export default function Step1SetupWizard({ initialWorkspaces = [], onComplete }: Step1SetupWizardProps) {
  const [selectedWsId, setSelectedWsId] = useState<string>(
    initialWorkspaces.length > 0 ? initialWorkspaces[0].id : "__new__"
  );
  const [wsName, setWsName] = useState("");
  const [appName, setAppName] = useState("");
  const [githubRepo, setGithubRepo] = useState("");
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState("");

  const handleLaunch = async (e: React.FormEvent) => {
    e.preventDefault();
    setError("");

    const trimmedApp = appName.trim();
    const trimmedWs = wsName.trim();
    const creatingNewWs = selectedWsId === "__new__" || initialWorkspaces.length === 0;

    if (creatingNewWs && !trimmedWs) {
      setError("Please enter a workspace name.");
      return;
    }
    if (!trimmedApp) {
      setError("Please enter an application name.");
      return;
    }

    setLoading(true);
    try {
      let targetWsId = selectedWsId;
      if (creatingNewWs) {
        const wsRes = await fetch(getApiUrl("/api/workspaces"), {
          method: "POST",
          headers: { "Content-Type": "application/json" },
          credentials: "include",
          body: JSON.stringify({ name: trimmedWs }),
        });
        const wsData = await wsRes.json().catch(() => ({}));
        if (!wsRes.ok) {
          throw new Error(wsData.detail || wsData.error || "Failed to create workspace.");
        }
        targetWsId = wsData.workspace?.id || wsData.id;
      }

      const appRes = await fetch(getApiUrl("/api/apps"), {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        credentials: "include",
        body: JSON.stringify({
          name: trimmedApp,
          workspace_id: targetWsId || undefined,
          github_repo: githubRepo.trim() || undefined,
        }),
      });
      const appData = await appRes.json().catch(() => ({}));
      if (!appRes.ok) {
        throw new Error(appData.detail || appData.error || "Failed to create application.");
      }

      onComplete();
    } catch (err) {
      setError(err instanceof Error ? err.message : "Something went wrong. Please try again.");
    } finally {
      setLoading(false);
    }
  };

  return (
    <div className="max-w-xl mx-auto py-8 sm:py-12 font-sans">
      <div className="text-center mb-7">
        <span className="inline-flex items-center gap-1.5 px-3 py-1 rounded-full bg-white border border-slate-200 text-[11px] font-bold uppercase tracking-wider text-slate-600 shadow-2xs">
          <Rocket size={12} className="text-[#111214]" />
          Express Setup • 15 Seconds
        </span>
        <h1 className="text-2xl sm:text-3xl font-extrabold tracking-tight text-[#111214] mt-3">
          Create your workspace &amp; first app
        </h1>
        <p className="text-sm text-slate-500 mt-1.5">
          We&apos;ll generate isolated Development &amp; Production API keys automatically.
        </p>
      </div>

      <form
        onSubmit={handleLaunch}
        className="bg-white border border-slate-200 rounded-2xl p-6 sm:p-8 shadow-[0_20px_50px_rgba(17,18,20,0.05)] space-y-5"
      >
        {error && (
          <div className="p-3 rounded-xl bg-rose-50 border border-rose-200 text-rose-700 text-xs font-semibold">
            {error}
          </div>
        )}

        {/* Workspace Selection or Creation */}
        <div>
          <label className="flex items-center gap-1.5 text-[11.5px] font-bold uppercase tracking-wider text-slate-600 mb-1.5">
            <Building2 size={13} /> Workspace Name
          </label>
          {initialWorkspaces.length > 0 && (
            <select
              value={selectedWsId}
              onChange={(e) => setSelectedWsId(e.target.value)}
              className="w-full mb-2 bg-[#F8FAFC] border border-slate-200 rounded-xl px-3.5 py-2.5 text-sm font-semibold text-[#111214] outline-none focus:border-[#111214] focus:bg-white cursor-pointer"
            >
              {initialWorkspaces.map((ws) => (
                <option key={ws.id} value={ws.id}>
                  Use existing: {ws.name}
                </option>
              ))}
              <option value="__new__">+ Create a new workspace</option>
            </select>
          )}
          {(selectedWsId === "__new__" || initialWorkspaces.length === 0) && (
            <input
              type="text"
              value={wsName}
              onChange={(e) => setWsName(e.target.value)}
              placeholder="e.g. Bharti Nexus Engineering"
              required
              className="w-full bg-[#F8FAFC] border border-slate-200 rounded-xl px-3.5 py-3 text-sm font-medium text-[#111214] placeholder:text-slate-400 outline-none focus:border-[#111214] focus:bg-white focus:ring-2 focus:ring-[#111214]/10 transition"
            />
          )}
        </div>

        {/* App Name */}
        <div>
          <label className="flex items-center gap-1.5 text-[11.5px] font-bold uppercase tracking-wider text-slate-600 mb-1.5">
            <Layers size={13} /> Application Name
          </label>
          <input
            type="text"
            value={appName}
            onChange={(e) => setAppName(e.target.value)}
            placeholder="e.g. MyApp Backend"
            required
            className="w-full bg-[#F8FAFC] border border-slate-200 rounded-xl px-3.5 py-3 text-sm font-medium text-[#111214] placeholder:text-slate-400 outline-none focus:border-[#111214] focus:bg-white focus:ring-2 focus:ring-[#111214]/10 transition"
          />
        </div>

        {/* Optional GitHub Repo */}
        <div>
          <label className="flex items-center justify-between text-[11.5px] font-bold uppercase tracking-wider text-slate-600 mb-1.5">
            <span className="inline-flex items-center gap-1.5">
              <GitBranch size={13} /> GitHub Repository
            </span>
            <span className="text-[10px] font-normal text-slate-400 lowercase">optional</span>
          </label>
          <input
            type="text"
            value={githubRepo}
            onChange={(e) => setGithubRepo(e.target.value)}
            placeholder="https://github.com/username/repo"
            className="w-full bg-[#F8FAFC] border border-slate-200 rounded-xl px-3.5 py-3 text-sm font-mono text-[#111214] placeholder:text-slate-400 outline-none focus:border-[#111214] focus:bg-white focus:ring-2 focus:ring-[#111214]/10 transition"
          />
        </div>

        <button
          type="submit"
          disabled={loading}
          className="w-full py-3.5 px-6 rounded-full bg-[#111214] hover:bg-slate-800 text-white text-sm font-bold inline-flex items-center justify-center gap-2 transition disabled:opacity-50 cursor-pointer"
        >
          {loading ? (
            <>
              <span className="w-4 h-4 border-2 border-white/30 border-t-white rounded-full animate-spin" />
              Creating workspace...
            </>
          ) : (
            <>
              Create &amp; Launch Dashboard
              <ArrowRight size={15} />
            </>
          )}
        </button>

        {/* Next-step reassurance */}
        <div className="pt-3 border-t border-slate-100 grid grid-cols-1 sm:grid-cols-2 gap-2 text-[11.5px] text-slate-500">
          <div className="flex items-center gap-1.5">
            <CheckCircle2 size={13} className="text-emerald-600 shrink-0" />
            <span>Install SDKs anytime from Dashboard</span>
          </div>
          <div className="flex items-center gap-1.5">
            <CheckCircle2 size={13} className="text-emerald-600 shrink-0" />
            <span>Add Production URL when ready</span>
          </div>
        </div>
      </form>
    </div>
  );
}
