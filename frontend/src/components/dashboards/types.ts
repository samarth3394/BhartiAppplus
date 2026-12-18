export type AppRole = "admin" | "project_manager" | "developer" | "tester" | "viewer";

export type RevenueImpactData = {
  hourly_revenue: number;
  currency: string;
  sla_target_pct: number;
  allowed_downtime_minutes_30d: number;
  downtime_minutes_7d: number;
  downtime_minutes_30d: number;
  sla_burn_rate_pct: number;
  sla_remaining_minutes: number;
  revenue_lost_7d: number;
  revenue_lost_30d: number;
  active_revenue_at_risk_per_hour: number;
  open_bug_exposure_per_hour: number;
  has_active_incident: boolean;
};

export type DashboardStatsResponse = {
  has_app: boolean;
  has_workspace?: boolean;
  workspaces?: Array<{ id: string; name: string }>;
  current_user_role?: string;
  role?: string;
  app?: {
    id: string;
    name: string;
    url: string;
    production_url?: string | null;
    prod_monitoring_enabled?: boolean;
    client_key?: string;
    dev_api_key?: string;
    prod_api_key?: string;
  };
  development?: {
    errors_count: number;
    bugs_count: number;
  };
  health_score?: number | { total?: number; score?: number; value?: number };
  bugs?: { total: number; active: number; resolved: number; severity: Record<string, number> };
  uptime?: {
    is_up: boolean;
    response_time_ms: number | null;
    last_checked?: string | null;
    percentage_24h: number;
    percentage_7d?: number;
    percentage_30d?: number;
  };
  ssl?: { days_remaining?: number | null };
  maintenance?: { total_tasks: number; overdue_tasks: number };
  incidents?: { active: number };
  revenue_impact?: RevenueImpactData;
  otlp?: { spans: number; error_spans: number; metrics: number };
};

export type ActivityItem = {
  id: string;
  title: string;
  user: string;
  time: string;
  statusColor: string;
};

export interface RoleDashboardProps {
  stats: DashboardStatsResponse | null;
  activities: ActivityItem[];
  appName: string;
  appUrl: string;
  healthScore: number;
  rev: RevenueImpactData;
  otlp: { spans: number; error_spans: number; metrics: number };
}

export function normalizeRole(raw?: string | null): AppRole {
  const val = (raw || "").toLowerCase().trim();
  if (val === "admin" || val === "owner") return "admin";
  if (val === "project_manager" || val === "pm" || val === "manager") return "project_manager";
  if (val === "developer" || val === "dev" || val === "engineer") return "developer";
  if (val === "tester" || val === "qa") return "tester";
  return "viewer";
}

export function parseHealthScore(raw: unknown): number {
  if (typeof raw === "number" && !Number.isNaN(raw)) return raw;
  if (typeof raw === "object" && raw !== null) {
    const obj = raw as { total?: number; score?: number; value?: number };
    const candidate = obj.total ?? obj.score ?? obj.value;
    if (typeof candidate === "number" && !Number.isNaN(candidate)) return candidate;
  }
  const num = Number(raw);
  return Number.isFinite(num) && num >= 0 ? num : 0;
}

export function formatMoney(amount: number, currency = "USD"): string {
  const sym = currency === "INR" ? "₹" : "$";
  return `${sym}${amount.toLocaleString(undefined, { maximumFractionDigits: 0 })}`;
}

export const DEFAULT_REVENUE_IMPACT: RevenueImpactData = {
  hourly_revenue: 0,
  currency: "USD",
  sla_target_pct: 99.9,
  allowed_downtime_minutes_30d: 43.2,
  downtime_minutes_7d: 0,
  downtime_minutes_30d: 0,
  sla_burn_rate_pct: 0,
  sla_remaining_minutes: 43.2,
  revenue_lost_7d: 0,
  revenue_lost_30d: 0,
  active_revenue_at_risk_per_hour: 0,
  open_bug_exposure_per_hour: 0,
  has_active_incident: false,
};

export const ROLE_META: Record<
  AppRole,
  {
    label: string;
    shortLabel: string;
    tagline: string;
    badgeClass: string;
    accentBg: string;
    accentText: string;
  }
> = {
  admin: {
    label: "Administrator",
    shortLabel: "Admin",
    tagline: "Full system telemetry, revenue & SLA governance, team access, and API security.",
    badgeClass: "bg-[#111214] text-[#D9FF5B] border-[#111214]",
    accentBg: "bg-[#111214]",
    accentText: "text-[#D9FF5B]",
  },
  project_manager: {
    label: "Project Manager",
    shortLabel: "PM",
    tagline: "Sprint Kanban velocity, roadmap milestones, bug triage queue, and SLA compliance.",
    badgeClass: "bg-[#0D80D8]/10 text-[#0D80D8] border-[#0D80D8]/30",
    accentBg: "bg-[#0D80D8]",
    accentText: "text-white",
  },
  developer: {
    label: "Developer",
    shortLabel: "Dev",
    tagline: "Assigned bug queue, live host CPU/RAM/Disk & OTLP traces, and AI Copilot root-cause.",
    badgeClass: "bg-[#D9FF5B]/40 text-[#111214] border-[#111214]/20",
    accentBg: "bg-[#D9FF5B]",
    accentText: "text-[#111214]",
  },
  tester: {
    label: "QA Tester",
    shortLabel: "Tester",
    tagline: "QA verification queue, uptime & failure alerts, reproduction logs, and bug reporting.",
    badgeClass: "bg-slate-100 text-slate-700 border-slate-200",
    accentBg: "bg-[#0D80D8]",
    accentText: "text-white",
  },
  viewer: {
    label: "Executive Viewer",
    shortLabel: "Viewer",
    tagline: "Read-only executive overview: health score, 24h uptime, roadmap, and public status.",
    badgeClass: "bg-slate-100 text-slate-700 border-slate-200",
    accentBg: "bg-slate-800",
    accentText: "text-white",
  },
};

export type AccessCapability = "Full" | "View" | "Edit" | "QA" | "None";

export const ROLE_ACCESS_MATRIX: Array<{
  module: string;
  admin: AccessCapability;
  project_manager: AccessCapability;
  developer: AccessCapability;
  tester: AccessCapability;
  viewer: AccessCapability;
}> = [
  { module: "Overview & Telemetry", admin: "Full", project_manager: "View", developer: "View", tester: "View", viewer: "View" },
  { module: "Bugs & Incident Triage", admin: "Full", project_manager: "Edit", developer: "Edit", tester: "QA", viewer: "None" },
  { module: "Kanban & Roadmap", admin: "Full", project_manager: "Full", developer: "Edit", tester: "QA", viewer: "View" },
  { module: "OTLP Logs & Infrastructure", admin: "Full", project_manager: "None", developer: "Full", tester: "View", viewer: "None" },
  { module: "AI Incident Copilot", admin: "Full", project_manager: "View", developer: "Full", tester: "None", viewer: "None" },
  { module: "Teams, Billing & API Keys", admin: "Full", project_manager: "Edit", developer: "None", tester: "None", viewer: "None" },
];
