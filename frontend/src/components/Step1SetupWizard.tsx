"use client";

import { useState, useEffect } from "react";
import {
  Building2,
  Users,
  GitBranch,
  Terminal,
  Globe,
  ArrowRight,
  CheckCircle2,
  Copy,
  Check,
  Plus,
  Key,
  Search,
  Lock,
} from "lucide-react";
import { getApiUrl } from "@/lib/api";
import AgentConnectGuide from "@/components/AgentConnectGuide";

interface WorkspaceSummary {
  id: string;
  name: string;
}

interface CreatedAppInfo {
  id: string;
  name: string;
  github_repo?: string | null;
  dev_api_key?: string;
  prod_api_key?: string;
  client_key?: string;
}

interface Step1SetupWizardProps {
  initialWorkspaces?: WorkspaceSummary[];
  onComplete: () => void;
}

const ROLE_OPTIONS = [
  { value: "admin", label: "Admin" },
  { value: "project_manager", label: "Project Manager" },
  { value: "developer", label: "Developer" },
  { value: "tester", label: "Tester" },
  { value: "viewer", label: "Viewer" },
];

export default function Step1SetupWizard({ initialWorkspaces = [], onComplete }: Step1SetupWizardProps) {
  const [step, setStep] = useState<1 | 2 | 3 | 4>(1);
  const [workspaces, setWorkspaces] = useState<WorkspaceSummary[]>(initialWorkspaces);
  const [workspace, setWorkspace] = useState<WorkspaceSummary | null>(
    initialWorkspaces.length > 0 ? initialWorkspaces[0] : null
  );

  // Step 1: Workspace & Team RBAC
  const [wsName, setWsName] = useState("");
  const [wsLoading, setWsLoading] = useState(false);
  const [memberEmail, setMemberEmail] = useState("");
  const [memberRole, setMemberRole] = useState("developer");
  const [invitedMembers, setInvitedMembers] = useState<Array<{ email: string; role: string }>>([]);
  const [inviteLoading, setInviteLoading] = useState(false);

  // Step 2: Create App & Connect GitHub
  const [appName, setAppName] = useState("");
  const [githubRepo, setGithubRepo] = useState("");
  const [appDescription, setAppDescription] = useState("");
  const [appLoading, setAppLoading] = useState(false);
  const [createdApp, setCreatedApp] = useState<CreatedAppInfo | null>(null);
  const [ghUsername, setGhUsername] = useState("");
  const [ghToken, setGhToken] = useState("");
  const [ghConnectedUser, setGhConnectedUser] = useState<{ login?: string; avatar_url?: string } | null>(null);
  const [ghOAuthConfigured, setGhOAuthConfigured] = useState(false);
  const [ghSearch, setGhSearch] = useState("");
  const [ghUrlInput, setGhUrlInput] = useState("");
  const [ghLoading, setGhLoading] = useState(false);
  const [ghRepos, setGhRepos] = useState<
    Array<{ id: number; name: string; full_name: string; description: string; language: string; private: boolean; updated_at?: string }>
  >([]);

  useEffect(() => {
    if (step !== 2) return;
    const initGithub = async () => {
      try {
        const stRes = await fetch(getApiUrl("/api/github/oauth/status"), { credentials: "include" });
        if (!stRes.ok) return;
        const st = await stRes.json();
        setGhOAuthConfigured(Boolean(st.oauth_configured));
        if (st.connected && ghRepos.length === 0) {
          setGhLoading(true);
          const rRes = await fetch(getApiUrl("/api/github/repos"), { credentials: "include" });
          if (rRes.ok) {
            const rData = await rRes.json();
            setGhRepos(rData.repos || []);
            if (rData.owner) setGhConnectedUser(rData.owner);
          }
          setGhLoading(false);
        }
      } catch {
        // Ignore offline errors
      }
    };
    initGithub();
  }, [step]);

  // Step 4: Production Monitoring
  const [prodUrl, setProdUrl] = useState("");
  const [prodLoading, setProdLoading] = useState(false);

  const [error, setError] = useState("");
  const [copiedKey, setCopiedKey] = useState<string | null>(null);

  const handleCopy = (val: string, label: string) => {
    navigator.clipboard.writeText(val);
    setCopiedKey(label);
    setTimeout(() => setCopiedKey(null), 1800);
  };

  const handleCreateWorkspace = async (e: React.FormEvent) => {
    e.preventDefault();
    setError("");
    if (!wsName.trim()) {
      setError("Please enter a workspace name.");
      return;
    }
    setWsLoading(true);
    try {
      const res = await fetch(getApiUrl("/api/workspaces"), {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        credentials: "include",
        body: JSON.stringify({ name: wsName.trim() }),
      });
      const data = await res.json();
      if (!res.ok) {
        setError(data.detail || "Failed to create workspace");
        return;
      }
      setWorkspaces((prev) => [...prev, data.workspace]);
      setWorkspace(data.workspace);
      setWsName("");
    } catch {
      setError("Network error while creating workspace.");
    } finally {
      setWsLoading(false);
    }
  };

  const handleInviteMember = async (e: React.FormEvent) => {
    e.preventDefault();
    setError("");
    if (!memberEmail.trim() || !workspace?.id) return;
    setInviteLoading(true);
    try {
      const res = await fetch(getApiUrl(`/api/workspaces/${workspace.id}/members`), {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        credentials: "include",
        body: JSON.stringify({ email: memberEmail.trim(), role: memberRole }),
      });
      const data = await res.json();
      if (!res.ok) {
        setError(data.detail || "Could not add member");
        return;
      }
      setInvitedMembers((prev) => [...prev, { email: memberEmail.trim(), role: memberRole }]);
      setMemberEmail("");
    } catch {
      setError("Network error while inviting member.");
    } finally {
      setInviteLoading(false);
    }
  };

  const createAppDirect = async (nameVal: string, repoVal: string, descVal: string) => {
    setError("");
    if (!nameVal.trim()) {
      setError("Please enter an application name.");
      return;
    }
    setAppLoading(true);
    try {
      const res = await fetch(getApiUrl("/api/apps"), {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        credentials: "include",
        body: JSON.stringify({
          name: nameVal.trim(),
          description: descVal.trim(),
          url: "",
          github_repo: repoVal.trim() || null,
          workspace_id: workspace?.id || null,
        }),
      });
      const data = await res.json();
      if (!res.ok) {
        setError(data.detail || "Failed to create application");
        return;
      }
      setCreatedApp(data.app);
      setStep(3);
    } catch {
      setError("Network error while creating application.");
    } finally {
      setAppLoading(false);
    }
  };

  const handleCreateApp = async (e: React.FormEvent) => {
    e.preventDefault();
    await createAppDirect(appName, githubRepo, appDescription);
  };

  const handleEnableProduction = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!createdApp) return;
    if (!prodUrl.trim()) {
      onComplete();
      return;
    }
    setError("");
    setProdLoading(true);
    try {
      const res = await fetch(getApiUrl(`/api/apps/${createdApp.id}`), {
        method: "PUT",
        headers: { "Content-Type": "application/json" },
        credentials: "include",
        body: JSON.stringify({
          production_url: prodUrl.trim(),
          prod_monitoring_enabled: true,
        }),
      });
      if (!res.ok) {
        const data = await res.json();
        setError(data.detail || "Failed to save production URL");
        return;
      }
      onComplete();
    } catch {
      setError("Network error while saving production settings.");
    } finally {
      setProdLoading(false);
    }
  };

  const devKey = createdApp?.dev_api_key || createdApp?.client_key || "";
  const prodKey = createdApp?.prod_api_key || createdApp?.client_key || "";
  const webhookUrl =
    typeof window !== "undefined"
      ? `${window.location.origin.replace(":3000", ":5000")}/api/github/webhook`
      : "/api/github/webhook";

  return (
    <div className="max-w-3xl mx-auto py-8 px-4 font-sans">
      <div className="mb-8">
        <span className="inline-flex items-center gap-1.5 px-3 py-1 rounded-full text-[11px] font-bold bg-slate-100 text-[#111214] border border-slate-200 mb-3">
          ONBOARDING • WORKSPACE → GITHUB → DEV → PRODUCTION
        </span>
        <h1 className="text-2xl sm:text-3xl font-extrabold text-[#111214] tracking-tight">
          Set up your BREXAL Project Flow
        </h1>
        <p className="text-[13.5px] text-slate-600 mt-1">
          Create your workspace, connect your GitHub repository for Development Management, and configure isolated Development &amp; Production monitoring.
        </p>
      </div>

      {/* 4-Step Industry Stepper */}
      <div className="grid grid-cols-2 sm:grid-cols-4 gap-2.5 mb-6">
        {[
          { num: 1, title: "Workspace & RBAC", icon: Building2 },
          { num: 2, title: "App & GitHub", icon: GitBranch },
          { num: 3, title: "Dev Monitoring", icon: Terminal },
          { num: 4, title: "Prod Monitoring", icon: Globe },
        ].map((item) => {
          const Icon = item.icon;
          const active = step === item.num;
          const done = step > item.num;
          return (
            <div
              key={item.num}
              className={`flex items-center gap-2 p-3 rounded-xl border text-xs font-bold transition-colors ${
                active
                  ? "bg-[#111214] text-white border-[#111214]"
                  : done
                  ? "bg-emerald-50 text-emerald-800 border-emerald-200"
                  : "bg-white text-slate-500 border-slate-200"
              }`}
            >
              {done ? <CheckCircle2 size={14} /> : <Icon size={14} />}
              <span className="truncate">
                {item.num}. {item.title}
              </span>
            </div>
          );
        })}
      </div>

      {error && (
        <div className="mb-5 px-4 py-3 rounded-xl bg-red-50 border border-red-200 text-red-700 text-xs font-semibold">
          {error}
        </div>
      )}

      <div className="bg-white border border-slate-200 rounded-2xl p-6 sm:p-8 shadow-[0_4px_20px_rgba(10,37,64,0.03)]">
        {/* STEP 1: Workspace & Team RBAC */}
        {step === 1 && (
          <div className="space-y-6">
            <div>
              <h2 className="text-lg font-bold text-[#111214]">1. Workspace &amp; Team Setup (RBAC)</h2>
              <p className="text-xs text-slate-500 mt-0.5">
                Create a new workspace (or select one), then add team members with their role.
              </p>
            </div>

            {workspaces.length > 0 && (
              <div>
                <label className="block text-xs font-semibold text-slate-700 mb-1.5">
                  Select Existing Workspace
                </label>
                <div className="flex flex-wrap gap-2">
                  {workspaces.map((w) => (
                    <button
                      key={w.id}
                      type="button"
                      onClick={() => setWorkspace(w)}
                      className={`px-3.5 py-2 rounded-xl border text-xs font-bold cursor-pointer ${
                        workspace?.id === w.id
                          ? "bg-[#111214] text-white border-[#111214]"
                          : "bg-slate-50 text-slate-700 border-slate-200 hover:bg-slate-100"
                      }`}
                    >
                      {w.name}
                    </button>
                  ))}
                </div>
              </div>
            )}

            <form onSubmit={handleCreateWorkspace} className="flex flex-col sm:flex-row gap-2.5">
              <input
                type="text"
                value={wsName}
                onChange={(e) => setWsName(e.target.value)}
                placeholder="New workspace name (e.g. Bharti Nexus Engineering)"
                className="flex-1 px-3.5 py-2.5 rounded-xl border border-slate-200 text-sm focus:outline-none focus:ring-2 focus:ring-[#111214]/15"
              />
              <button
                type="submit"
                disabled={wsLoading || !wsName.trim()}
                className="inline-flex items-center justify-center gap-1.5 px-4 py-2.5 rounded-xl bg-slate-100 text-[#111214] border border-slate-200 text-xs font-bold hover:bg-slate-200 disabled:opacity-50 cursor-pointer"
              >
                <Plus size={14} />
                {wsLoading ? "Creating..." : "Create Workspace"}
              </button>
            </form>

            {workspace && (
              <div className="pt-4 border-t border-slate-100 space-y-3">
                <div className="flex items-center gap-2 text-xs font-bold text-[#111214]">
                  <Users size={14} />
                  Add Team Members to &ldquo;{workspace.name}&rdquo; (Optional)
                </div>
                <form onSubmit={handleInviteMember} className="flex flex-col sm:flex-row gap-2.5">
                  <input
                    type="email"
                    value={memberEmail}
                    onChange={(e) => setMemberEmail(e.target.value)}
                    placeholder="teammate@company.com"
                    className="flex-1 px-3.5 py-2.5 rounded-xl border border-slate-200 text-sm focus:outline-none focus:ring-2 focus:ring-[#111214]/15"
                  />
                  <select
                    value={memberRole}
                    onChange={(e) => setMemberRole(e.target.value)}
                    className="px-3.5 py-2.5 rounded-xl border border-slate-200 text-xs font-bold bg-white text-[#111214]"
                  >
                    {ROLE_OPTIONS.map((r) => (
                      <option key={r.value} value={r.value}>
                        {r.label}
                      </option>
                    ))}
                  </select>
                  <button
                    type="submit"
                    disabled={inviteLoading || !memberEmail.trim()}
                    className="inline-flex items-center justify-center gap-1.5 px-4 py-2.5 rounded-xl bg-slate-100 text-[#111214] border border-slate-200 text-xs font-bold hover:bg-slate-200 disabled:opacity-50 cursor-pointer"
                  >
                    <Plus size={14} />
                    {inviteLoading ? "Adding..." : "Add Member"}
                  </button>
                </form>

                {invitedMembers.length > 0 && (
                  <div className="space-y-1.5">
                    {invitedMembers.map((m, i) => (
                      <div
                        key={i}
                        className="flex items-center justify-between px-3.5 py-2 rounded-xl bg-slate-50 border border-slate-200 text-xs"
                      >
                        <span className="font-semibold text-[#111214]">{m.email}</span>
                        <span className="px-2 py-0.5 rounded-full bg-white border border-slate-200 font-mono text-[10.5px] uppercase text-slate-600">
                          {m.role}
                        </span>
                      </div>
                    ))}
                  </div>
                )}
              </div>
            )}

            <div className="flex justify-end pt-3 border-t border-slate-100">
              <button
                type="button"
                disabled={!workspace}
                onClick={() => setStep(2)}
                className="inline-flex items-center gap-2 px-5 py-2.5 rounded-xl bg-[#111214] text-white text-xs font-bold hover:bg-slate-800 disabled:opacity-40 cursor-pointer"
              >
                Next: Create App &amp; Connect GitHub
                <ArrowRight size={14} />
              </button>
            </div>
          </div>
        )}

        {/* STEP 2: Vercel-style Import Git Repository */}
        {step === 2 && (
          <div className="space-y-5">
            <div className="flex flex-wrap items-center justify-between gap-3">
              <div>
                <h2 className="text-lg font-bold text-[#111214]">
                  Import Git Repository
                </h2>
                <p className="text-xs text-slate-500 mt-0.5">
                  Connect your GitHub account to import a repository in one click, or paste a repository URL.
                </p>
              </div>
              {ghOAuthConfigured && !ghConnectedUser && (
                <button
                  type="button"
                  onClick={() => {
                    window.location.href = getApiUrl("/api/github/oauth/start");
                  }}
                  className="inline-flex items-center gap-2 px-4 py-2 rounded-xl bg-[#111214] text-white text-xs font-bold hover:bg-slate-800 cursor-pointer"
                >
                  <GitBranch size={14} />
                  Continue with GitHub
                </button>
              )}
            </div>

            {/* + Enter a git repository URL... */}
            <div className="flex gap-2">
              <input
                type="text"
                value={ghUrlInput}
                onChange={(e) => setGhUrlInput(e.target.value)}
                placeholder="+ Enter a git repository URL (e.g. https://github.com/samarth3394/MyApp)"
                className="flex-1 px-3.5 py-2.5 rounded-xl border border-slate-200 text-xs font-mono focus:outline-none focus:ring-2 focus:ring-[#111214]/15"
              />
              <button
                type="button"
                disabled={appLoading || !ghUrlInput.trim()}
                onClick={() => {
                  const clean = ghUrlInput.trim().replace(/^https?:\/\/github\.com\//i, "").replace(/\.git$/i, "").replace(/\/+$/, "");
                  const nameGuess = clean.split("/").pop() || clean;
                  createAppDirect(nameGuess, clean, "");
                }}
                className="px-4 py-2.5 rounded-xl bg-[#111214] text-white text-xs font-bold hover:bg-slate-800 disabled:opacity-40 cursor-pointer shrink-0"
              >
                {appLoading ? "Importing..." : "Import URL"}
              </button>
            </div>

            {/* GitHub Connect / Repo List */}
            {ghRepos.length === 0 ? (
              <div className="p-4 rounded-xl bg-slate-50 border border-slate-200 space-y-3">
                <div className="flex items-center justify-between">
                  <span className="text-xs font-bold text-[#111214]">
                    Connect GitHub Account to list your repositories
                  </span>
                </div>
                <div className="flex flex-col sm:flex-row gap-2">
                  <input
                    type="text"
                    value={ghUsername}
                    onChange={(e) => setGhUsername(e.target.value)}
                    placeholder="GitHub username (e.g. samarth3394)"
                    className="flex-1 px-3 py-2 rounded-lg border border-slate-200 bg-white text-xs font-mono"
                  />
                  <input
                    type="password"
                    value={ghToken}
                    onChange={(e) => setGhToken(e.target.value)}
                    placeholder="GitHub Token (optional, for private repos)"
                    className="flex-1 px-3 py-2 rounded-lg border border-slate-200 bg-white text-xs font-mono"
                  />
                  <button
                    type="button"
                    disabled={ghLoading || (!ghUsername.trim() && !ghToken.trim())}
                    onClick={async () => {
                      setError("");
                      setGhLoading(true);
                      try {
                        const params = new URLSearchParams();
                        if (ghUsername.trim()) params.set("username", ghUsername.trim());
                        if (ghToken.trim()) params.set("token", ghToken.trim());
                        const res = await fetch(getApiUrl(`/api/github/repos?${params.toString()}`), {
                          credentials: "include",
                        });
                        const data = await res.json();
                        if (!res.ok) {
                          setError(data.detail || "Could not load GitHub repositories");
                        } else {
                          setGhRepos(data.repos || []);
                          setGhConnectedUser(data.owner || { login: ghUsername.trim() || "GitHub" });
                        }
                      } catch {
                        setError("Failed to connect to GitHub API");
                      } finally {
                        setGhLoading(false);
                      }
                    }}
                    className="inline-flex items-center justify-center gap-1.5 px-4 py-2 rounded-lg bg-[#111214] text-white text-xs font-bold hover:bg-slate-800 disabled:opacity-50 cursor-pointer"
                  >
                    <GitBranch size={13} />
                    {ghLoading ? "Loading..." : "Load Repos"}
                  </button>
                </div>
              </div>
            ) : (
              <div className="space-y-3">
                {/* Account Pill + Search Bar (Vercel style) */}
                <div className="flex flex-col sm:flex-row gap-2.5">
                  <div className="inline-flex items-center justify-between gap-2 px-3 py-2 rounded-xl border border-slate-200 bg-slate-50 text-xs font-bold text-[#111214] sm:w-56">
                    <div className="flex items-center gap-2 min-w-0">
                      {ghConnectedUser?.avatar_url ? (
                        <img src={ghConnectedUser.avatar_url} alt="" className="w-5 h-5 rounded-full" />
                      ) : (
                        <GitBranch size={14} />
                      )}
                      <span className="truncate">{ghConnectedUser?.login || ghUsername || "GitHub"}</span>
                    </div>
                    <button
                      type="button"
                      onClick={() => {
                        setGhRepos([]);
                        setGhConnectedUser(null);
                      }}
                      className="text-[10.5px] font-semibold text-slate-500 hover:text-[#111214] cursor-pointer"
                    >
                      Switch
                    </button>
                  </div>
                  <div className="relative flex-1">
                    <Search size={14} className="absolute left-3 top-1/2 -translate-y-1/2 text-slate-400" />
                    <input
                      type="text"
                      value={ghSearch}
                      onChange={(e) => setGhSearch(e.target.value)}
                      placeholder="Search repositories..."
                      className="w-full pl-9 pr-3.5 py-2 rounded-xl border border-slate-200 text-xs focus:outline-none focus:ring-2 focus:ring-[#111214]/15"
                    />
                  </div>
                </div>

                {/* Repo List */}
                <div className="max-h-72 overflow-y-auto divide-y divide-slate-200 border border-slate-200 rounded-xl bg-white">
                  {ghRepos
                    .filter((r) =>
                      !ghSearch.trim() ||
                      r.name.toLowerCase().includes(ghSearch.toLowerCase()) ||
                      r.full_name.toLowerCase().includes(ghSearch.toLowerCase())
                    )
                    .map((repo) => (
                      <div key={repo.id} className="flex items-center justify-between gap-3 px-4 py-3 hover:bg-slate-50/70">
                        <div className="min-w-0">
                          <div className="flex items-center gap-2">
                            <span className="text-xs font-bold text-[#111214] truncate">{repo.name}</span>
                            {repo.private && <Lock size={11} className="text-slate-400 shrink-0" />}
                            {repo.language && (
                              <span className="text-[10px] font-mono px-1.5 py-0.5 rounded bg-slate-100 text-slate-600">
                                {repo.language}
                              </span>
                            )}
                            {repo.updated_at && (
                              <span className="text-[11px] text-slate-400">
                                · {new Date(repo.updated_at).toLocaleDateString(undefined, { month: "short", day: "numeric" })}
                              </span>
                            )}
                          </div>
                          {repo.description && (
                            <p className="text-[11px] text-slate-500 truncate mt-0.5">{repo.description}</p>
                          )}
                        </div>
                        <button
                          type="button"
                          disabled={appLoading}
                          onClick={() => createAppDirect(repo.name, repo.full_name, repo.description || "")}
                          className="px-3.5 py-1.5 rounded-lg bg-[#111214] text-white text-xs font-bold hover:bg-slate-800 shrink-0 disabled:opacity-50 cursor-pointer"
                        >
                          {appLoading ? "..." : "Import"}
                        </button>
                      </div>
                    ))}
                </div>
              </div>
            )}

            <div className="pt-2 border-t border-slate-100 flex items-center justify-between">
              <button
                type="button"
                onClick={() => setStep(1)}
                className="text-xs font-semibold text-slate-500 hover:text-[#111214] cursor-pointer"
              >
                Back
              </button>
              <span className="text-[11px] text-slate-400">
                Or create manually below
              </span>
            </div>

            <form onSubmit={handleCreateApp} className="grid grid-cols-1 sm:grid-cols-3 gap-2.5 pt-1">
              <input
                type="text"
                value={appName}
                onChange={(e) => setAppName(e.target.value)}
                placeholder="Manual App Name"
                className="px-3 py-2 rounded-xl border border-slate-200 text-xs"
                required
              />
              <input
                type="text"
                value={githubRepo}
                onChange={(e) => setGithubRepo(e.target.value)}
                placeholder="owner/repo (optional)"
                className="px-3 py-2 rounded-xl border border-slate-200 text-xs font-mono"
              />
              <button
                type="submit"
                disabled={appLoading}
                className="inline-flex items-center justify-center gap-1.5 px-4 py-2 rounded-xl bg-slate-100 text-[#111214] border border-slate-200 text-xs font-bold hover:bg-slate-200 disabled:opacity-50 cursor-pointer"
              >
                {appLoading ? "Creating..." : "Create Manually"}
                <ArrowRight size={13} />
              </button>
            </form>
          </div>
        )}

        {/* STEP 3: Development Monitoring & GitHub Webhook */}
        {step === 3 && createdApp && (
          <div className="space-y-5">
            <div>
              <h2 className="text-lg font-bold text-[#111214]">
                3. Development Monitoring &amp; GitHub Webhook ({createdApp.name})
              </h2>
              <p className="text-xs text-slate-500 mt-0.5">
                Use these before deploying to production. Development data is strictly isolated from Production SLA &amp; Health Score.
              </p>
            </div>

            <AgentConnectGuide
              appName={createdApp.name}
              devKey={devKey}
              prodKey={prodKey}
              defaultEnvironment="development"
            />

            <div className="p-3.5 rounded-xl bg-slate-50 border border-slate-200 flex items-center justify-between gap-3">
              <div className="min-w-0">
                <div className="flex items-center gap-1.5 text-[11px] font-bold text-slate-500 uppercase">
                  <GitBranch size={12} />
                  GitHub Webhook URL (Pull Request Events)
                </div>
                <div className="text-xs font-mono font-bold text-[#111214] truncate mt-0.5">
                  {webhookUrl}
                </div>
              </div>
              <button
                type="button"
                onClick={() => handleCopy(webhookUrl, "webhook")}
                className="inline-flex items-center gap-1 px-3 py-1.5 rounded-lg bg-white border border-slate-200 text-[11px] font-bold text-[#111214] hover:bg-slate-100 shrink-0 cursor-pointer"
              >
                {copiedKey === "webhook" ? <Check size={12} /> : <Copy size={12} />}
                {copiedKey === "webhook" ? "Copied" : "Copy"}
              </button>
            </div>

            {/* Host agent moved into AgentConnectGuide */}

            <div className="flex justify-end">
              <button
                type="button"
                onClick={() => setStep(4)}
                className="inline-flex items-center gap-2 px-5 py-2.5 rounded-xl bg-[#111214] text-white text-xs font-bold hover:bg-slate-800 cursor-pointer"
              >
                Next: Production Monitoring
                <ArrowRight size={14} />
              </button>
            </div>
          </div>
        )}

        {/* STEP 4: Production Monitoring */}
        {step === 4 && createdApp && (
          <form onSubmit={handleEnableProduction} className="space-y-5">
            <div>
              <h2 className="text-lg font-bold text-[#111214]">
                4. Production Monitoring ({createdApp.name})
              </h2>
              <p className="text-xs text-slate-500 mt-0.5">
                If your app is already deployed, enter its Live Production URL to start 24×7 Uptime, Health Score, and SLA monitoring. Otherwise, leave it blank and add it after deployment.
              </p>
            </div>

            <div className="p-3.5 rounded-xl bg-slate-50 border border-slate-200 flex items-center justify-between gap-3">
              <div className="min-w-0">
                <div className="flex items-center gap-1.5 text-[11px] font-bold text-slate-500 uppercase">
                  <Key size={12} />
                  Production API Key (`X-Nexvora-Key`)
                </div>
                <div className="text-xs font-mono font-bold text-[#111214] truncate mt-0.5">
                  {prodKey}
                </div>
              </div>
              <button
                type="button"
                onClick={() => handleCopy(prodKey, "prod")}
                className="inline-flex items-center gap-1 px-3 py-1.5 rounded-lg bg-white border border-slate-200 text-[11px] font-bold text-[#111214] hover:bg-slate-100 shrink-0 cursor-pointer"
              >
                {copiedKey === "prod" ? <Check size={12} /> : <Copy size={12} />}
                {copiedKey === "prod" ? "Copied" : "Copy"}
              </button>
            </div>

            <div>
              <label className="block text-xs font-semibold text-slate-700 mb-1.5">
                Live Production URL (Optional — add now or after deploy)
              </label>
              <input
                type="url"
                value={prodUrl}
                onChange={(e) => setProdUrl(e.target.value)}
                placeholder="https://myapp.com"
                className="w-full px-3.5 py-2.5 rounded-xl border border-slate-200 text-sm font-mono focus:outline-none focus:ring-2 focus:ring-[#111214]/15"
              />
            </div>

            <div className="flex items-center justify-between pt-2">
              <button
                type="button"
                onClick={onComplete}
                className="text-xs font-semibold text-slate-500 hover:text-[#111214] cursor-pointer"
              >
                Skip for now &amp; Open Console
              </button>
              <button
                type="submit"
                disabled={prodLoading}
                className="inline-flex items-center gap-2 px-5 py-2.5 rounded-xl bg-[#111214] text-white text-xs font-bold hover:bg-slate-800 disabled:opacity-50 cursor-pointer"
              >
                {prodLoading ? "Saving..." : prodUrl.trim() ? "Enable Production & Open Console" : "Open Console"}
                <ArrowRight size={14} />
              </button>
            </div>
          </form>
        )}
      </div>
    </div>
  );
}
