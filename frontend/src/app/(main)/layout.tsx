"use client";

import React, { useState, useEffect } from "react";
import Link from "next/link";
import { usePathname, useRouter } from "next/navigation";
import { Logo } from "@/components/Logo";
import { CommandPalette } from "@/components/CommandPalette";
import { Toaster } from "sonner";
import { getApiUrl } from "@/lib/api";
import {
  LayoutDashboard,
  Bug,
  Zap,
  Activity,
  Settings,
  KanbanSquare,
  Map,
  Wrench,
  Users,
  LogOut,
  Menu,
  X,
  Server,
  ChevronDown,
  Check,
  Plus,
  Folder,
  Box,
  MessageSquare,
  ChevronRight,
  Terminal,
  Bell,
  PanelLeftClose,
  PanelLeftOpen,
  ShieldAlert,
  ArrowLeft,
  Plug,
} from "lucide-react";
import AgentConnectGuide from "@/components/AgentConnectGuide";
import {
  type AppRole,
  getDefaultRouteForRole,
  getRoleConfig,
  isRouteAllowed,
  normalizeRole,
} from "@/lib/rbac";

interface AuthUser {
  id?: string;
  email: string;
  full_name: string;
  avatar_url?: string | null;
  role?: string;
}

const DEMO_FALLBACK_USER: AuthUser = {
  email: "",
  full_name: "",
  avatar_url: "",
  role: "admin",
};

export default function MainLayout({ children }: { children: React.ReactNode }) {
  const pathname = usePathname();
  const router = useRouter();
  const [isMobileMenuOpen, setIsMobileMenuOpen] = useState(false);
  const [isSidebarCollapsed, setIsSidebarCollapsed] = useState(false);
  
  const [apps, setApps] = useState<any[]>([]);
  const [workspaces, setWorkspaces] = useState<any[]>([]);
  const [currentAppId, setCurrentAppId] = useState<string | null>(null);
  const [currentWorkspaceId, setCurrentWorkspaceId] = useState<string | null>(null);
  const [isDropdownOpen, setIsDropdownOpen] = useState(false);
  const [expandedGroups, setExpandedGroups] = useState<Record<string, boolean>>({
    Monitor: true,
    Workflow: true,
    Workspace: true
  });

  const toggleGroup = (title: string) => {
    setExpandedGroups(prev => ({
      ...prev,
      [title]: !prev[title]
    }));
  };

  // Modals
  const [showAppModal, setShowAppModal] = useState(false);
  const [showWorkspaceModal, setShowWorkspaceModal] = useState(false);
  const [newName, setNewName] = useState("");
  const [newUrl, setNewUrl] = useState("");

  const [notifications, setNotifications] = useState<any[]>([]);
  const [isNotificationsOpen, setIsNotificationsOpen] = useState(false);

  const [authUser, setAuthUser] = useState<AuthUser>(DEMO_FALLBACK_USER);
  const [activeRole, setActiveRole] = useState<AppRole>("admin");
  const [backendAllowedRoutes, setBackendAllowedRoutes] = useState<string[] | null>(null);
  const [authLoaded, setAuthLoaded] = useState(false);
  const [navLoaded, setNavLoaded] = useState(false);
  const [topEnv, setTopEnv] = useState<"development" | "production">("development");
  const [connectModalOpen, setConnectModalOpen] = useState(false);

  useEffect(() => {
    if (typeof window !== "undefined") {
      const saved = window.localStorage.getItem("brexal_env");
      if (saved === "production" || saved === "development") {
        setTopEnv(saved);
      }
    }
  }, []);

  const handleSwitchTopEnv = (nextEnv: "development" | "production") => {
    setTopEnv(nextEnv);
    if (typeof window !== "undefined") {
      window.localStorage.setItem("brexal_env", nextEnv);
      window.dispatchEvent(new CustomEvent("brexal-env-change", { detail: nextEnv }));
    }
  };

  const fetchAuthMe = async () => {
    try {
      const meRes = await fetch(getApiUrl("/api/auth/me"), { credentials: "include" });
      if (meRes.ok) {
        const meData = await meRes.json();
        const userPayload = meData.user ?? meData;
        const resolvedRole = normalizeRole(
          meData.role ?? userPayload?.role ?? "viewer"
        );
        setAuthUser({
          id: userPayload?.id,
          email: userPayload?.email || DEMO_FALLBACK_USER.email,
          full_name: userPayload?.full_name || userPayload?.name || DEMO_FALLBACK_USER.full_name,
          avatar_url: userPayload?.avatar_url || DEMO_FALLBACK_USER.avatar_url,
          role: resolvedRole,
        });
        setActiveRole(resolvedRole);
        setBackendAllowedRoutes(
          Array.isArray(meData.allowed_routes) ? meData.allowed_routes : null
        );
      } else {
        // Graceful fallback if unauthenticated
        setAuthUser(DEMO_FALLBACK_USER);
        setActiveRole("admin");
        setBackendAllowedRoutes(null);
      }
    } catch {
      // Graceful fallback if backend is unreachable
      setAuthUser(DEMO_FALLBACK_USER);
      setActiveRole("admin");
      setBackendAllowedRoutes(null);
    } finally {
      setAuthLoaded(true);
    }
  };

  const fetchData = async () => {
    try {
      const [wRes, aRes, nRes] = await Promise.all([
        fetch(getApiUrl("/api/workspaces"), { credentials: "include" }),
        fetch(getApiUrl("/api/apps"), { credentials: "include" }),
        fetch(getApiUrl("/api/notifications"), { credentials: "include" }),
      ]);
      if (wRes.ok) {
        const wData = await wRes.json();
        setWorkspaces(wData.workspaces || []);
        setCurrentWorkspaceId(wData.current_workspace_id);
      }
      if (aRes.ok) {
        const aData = await aRes.json();
        setApps(aData.apps || []);
        setCurrentAppId(aData.current_app_id);
      }
      if (nRes.ok) {
        const nData = await nRes.json();
        setNotifications(nData.notifications || []);
      }
    } catch {
      // Silently fail if backend is unreachable, it will retry on next poll
    } finally {
      setNavLoaded(true);
    }
  };

  useEffect(() => {
    fetchAuthMe();
    fetchData();
    const interval = setInterval(fetchData, 30000); // poll every 30s
    return () => clearInterval(interval);
  }, []);

  const markNotificationAsRead = async (id: string) => {
    try {
      await fetch(getApiUrl(`/api/notifications/${id}/read`), { method: "POST", credentials: "include" });
      setNotifications(prev => prev.map(n => n.id === id ? { ...n, is_read: true } : n));
    } catch (err) { console.error(err); }
  };

  const markAllNotificationsAsRead = async () => {
    try {
      await fetch(getApiUrl("/api/notifications/read-all"), { method: "POST", credentials: "include" });
      setNotifications(prev => prev.map(n => ({ ...n, is_read: true })));
    } catch (err) { console.error(err); }
  };

  const switchWorkspace = async (workspaceId: string) => {
    try {
      await fetch(getApiUrl(`/api/workspaces/switch/${workspaceId}`), {
        method: "POST",
        credentials: "include"
      });
      window.location.reload();
    } catch (err) {
      console.error(err);
    }
  };

  const switchApp = async (appId: string) => {
    try {
      await fetch(getApiUrl(`/api/apps/switch/${appId}`), {
        method: "POST",
        credentials: "include"
      });
      setCurrentAppId(appId);
      window.location.reload();
    } catch (err) {
      console.error(err);
      setCurrentAppId(appId);
    }
  };

  const handleSignOut = async () => {
    try {
      await fetch(getApiUrl("/api/auth/logout"), {
        method: "POST",
        credentials: "include"
      });
      router.push("/login");
    } catch (err) {
      console.error("Sign out failed", err);
      router.push("/login");
    }
  };

  const createWorkspace = async () => {
    if (!newName.trim()) return;
    try {
      const res = await fetch(getApiUrl("/api/workspaces"), {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        credentials: "include",
        body: JSON.stringify({ name: newName })
      });
      if (res.ok) {
        window.location.reload();
      } else {
        const errorData = await res.json();
        alert(errorData.detail || "Failed to create workspace");
      }
    } catch (err) {
      console.error(err);
      alert("An error occurred");
    }
  };

  const createApp = async () => {
    if (!newName.trim()) return;
    try {
      const res = await fetch(getApiUrl("/api/apps"), {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        credentials: "include",
        body: JSON.stringify({ name: newName, url: newUrl, workspace_id: currentWorkspaceId || "personal" })
      });
      if (res.ok) {
        window.location.reload();
      } else {
        const errorData = await res.json();
        alert(errorData.detail || "Failed to create app");
      }
    } catch (err) {
      console.error(err);
      alert("An error occurred");
    }
  };

  const navGroups = [
    {
      title: "Monitor",
      items: [
        { name: "Dashboard", href: "/dashboard", icon: LayoutDashboard },
        { name: "AI Copilot", href: "/ai-dashboard", icon: Zap },
        { name: "Uptime", href: "/uptime", icon: Activity },
        { name: "Logs", href: "/logs", icon: Terminal },
        { name: "Infrastructure", href: "/infrastructure", icon: Server },
      ]
    },
    {
      title: "Workflow",
      items: [
        { name: "Issues & Bugs", href: "/bugs", icon: Bug },
        { name: "Kanban", href: "/kanban", icon: KanbanSquare },
        { name: "Maintenance", href: "/maintenance", icon: Wrench },
        { name: "Roadmap", href: "/roadmap", icon: Map },
      ]
    },
    {
      title: "Workspace",
      items: [
        { name: "Inbox", href: "/inbox", icon: MessageSquare },
        { name: "Teams", href: "/teams", icon: Users },
        { name: "Settings", href: "/settings", icon: Settings },
      ]
    }
  ];

  const displayedApps = apps;
  const currentApp = displayedApps.find(a => a.id === currentAppId) || displayedApps[0] || null;
  const currentWorkspace = workspaces.find(w => w.id === currentWorkspaceId) || (workspaces.length > 0 ? workspaces[0] : null);

  const roleConfig = getRoleConfig(activeRole);
  const filteredNavGroups = navGroups
    .map((group) => ({
      ...group,
      items: group.items.filter((item) =>
        isRouteAllowed(activeRole, item.href, backendAllowedRoutes)
      ),
    }))
    .filter((group) => group.items.length > 0);

  const routeAllowed =
    !authLoaded || isRouteAllowed(activeRole, pathname, backendAllowedRoutes);
  const defaultRoute = getDefaultRouteForRole(activeRole);
  const settingsAllowed = isRouteAllowed(activeRole, "/settings", backendAllowedRoutes);

  return (
    <div className="min-h-screen bg-white text-[#111214] flex font-['Manrope',sans-serif] selection:bg-slate-200/60">
      {/* Mobile Menu Toggle */}
      <div className="lg:hidden fixed top-3 right-4 z-50">
        <button 
          onClick={() => setIsMobileMenuOpen(!isMobileMenuOpen)} 
          className="p-2 bg-white rounded-xl border border-slate-200 shadow-sm text-[#111214]"
        >
          {isMobileMenuOpen ? <X size={18} /> : <Menu size={18} />}
        </button>
      </div>

      {/* Sidebar */}
      <aside className={`
        fixed inset-y-0 left-0 z-40 h-screen bg-white text-[#111214] border-r border-slate-100 flex flex-col transition-all duration-300 ease-in-out
        w-64 ${isSidebarCollapsed ? "lg:w-[72px]" : "lg:w-64"}
        ${isMobileMenuOpen ? "translate-x-0" : "-translate-x-full"} lg:translate-x-0 lg:sticky lg:top-0 shrink-0
      `}>
        <div className={`py-3.5 flex items-center h-14 border-b border-slate-100 bg-white shrink-0 ${isSidebarCollapsed ? "lg:justify-center lg:px-2 px-5 justify-between" : "px-5 justify-between"}`}>
          <Link href="/" className={`flex items-center group ${isSidebarCollapsed ? "lg:hidden" : ""}`}>
            <span className="font-['Manrope',sans-serif] font-extrabold text-[18px] tracking-tight text-[#111214]">
              BREXAL
            </span>
          </Link>
          <div className="flex items-center gap-2">
            {!isSidebarCollapsed && (
              <span className="px-2 py-0.5 rounded-full text-[9px] font-mono font-bold bg-slate-100 text-slate-600 border border-slate-200/80 uppercase tracking-wider">
                CONSOLE
              </span>
            )}
            <button
              type="button"
              onClick={() => setIsSidebarCollapsed((v) => !v)}
              title={isSidebarCollapsed ? "Open sidebar" : "Close sidebar"}
              aria-label={isSidebarCollapsed ? "Open sidebar" : "Close sidebar"}
              className="hidden lg:inline-flex p-1.5 rounded-lg text-slate-400 hover:text-[#111214] hover:bg-slate-100 transition-colors cursor-pointer"
            >
              {isSidebarCollapsed ? <PanelLeftOpen size={17} /> : <PanelLeftClose size={17} />}
            </button>
          </div>
        </div>
        
        <nav className="flex-1 min-h-0 px-3 py-4 space-y-4 overflow-y-auto">
          {filteredNavGroups.map((group, idx) => {
            const isExpanded = isSidebarCollapsed ? true : expandedGroups[group.title];
            return (
              <div key={idx} className="flex flex-col">
                <button 
                  onClick={() => toggleGroup(group.title)}
                  className={`w-full px-2.5 py-1 flex justify-between items-center text-slate-400 hover:text-[#111214] transition-colors rounded-md cursor-pointer ${isSidebarCollapsed ? "lg:hidden" : ""}`}
                >
                  <span className="text-[10px] font-bold tracking-[0.16em] uppercase">{group.title}</span>
                  {isExpanded ? <ChevronDown size={12} /> : <ChevronRight size={12} />}
                </button>
                <div className={`grid transition-all duration-200 ease-in-out ${isExpanded ? "grid-rows-[1fr] opacity-100 mt-1.5" : "grid-rows-[0fr] opacity-0"}`}>
                  <div className="overflow-hidden space-y-1">
                    {group.items.map((item) => {
                      const Icon = item.icon;
                      const isActive = pathname === item.href || pathname.startsWith(`${item.href}/`);
                      return (
                        <Link
                          key={item.name}
                          href={item.href}
                          title={item.name}
                          onClick={() => setIsMobileMenuOpen(false)}
                          className={`
                            flex items-center rounded-xl text-[13px] font-medium transition-all duration-150 whitespace-nowrap overflow-hidden
                            ${isSidebarCollapsed ? "lg:justify-center lg:px-0 lg:py-2.5 justify-between px-3 py-2" : "justify-between px-3 py-2"}
                            ${isActive 
                              ? "bg-slate-100 text-[#111214] font-semibold" 
                              : "text-slate-500 hover:text-[#111214] hover:bg-slate-50"}
                          `}
                        >
                          <span className="flex items-center gap-2.5 min-w-0">
                            <Icon size={16} className={`shrink-0 ${isActive ? "text-[#111214]" : "text-slate-400"}`} />
                            <span className={`truncate ${isSidebarCollapsed ? "lg:hidden" : ""}`}>{item.name}</span>
                          </span>
                          {isActive && <span className={`w-1.5 h-1.5 rounded-full bg-[#111214] shrink-0 ${isSidebarCollapsed ? "lg:hidden" : ""}`} />}
                        </Link>
                      );
                    })}
                  </div>
                </div>
              </div>
            );
          })}
        </nav>

        {/* User Info & Sign out in Sidebar */}
        <div className="p-3 border-t border-slate-200 bg-white shrink-0">
            {!authLoaded ? (
              <div className="flex items-center gap-2.5 px-2.5 py-2 mb-1.5 rounded-xl bg-slate-50 border border-slate-200/70 animate-pulse">
                <div className="w-8 h-8 rounded-full bg-slate-200 shrink-0" />
                <div className={`flex-1 space-y-1.5 ${isSidebarCollapsed ? "lg:hidden" : ""}`}>
                  <div className="h-3 w-20 bg-slate-200 rounded" />
                  <div className="h-2.5 w-28 bg-slate-200 rounded" />
                </div>
              </div>
            ) : (
            <div className={`flex items-center gap-2.5 px-2.5 py-2 mb-1.5 rounded-xl bg-slate-50 border border-slate-200/70 ${isSidebarCollapsed ? "lg:justify-center lg:px-1" : ""}`}>
            {authUser.avatar_url ? (
              <img 
                src={authUser.avatar_url} 
                alt={authUser.full_name} 
                className="w-8 h-8 rounded-full object-cover border border-slate-200 shadow-xs shrink-0" 
              />
            ) : (
              <div className="w-8 h-8 rounded-full bg-[#111214] text-white text-xs font-bold flex items-center justify-center shrink-0">
                {(authUser.full_name || authUser.email || "U").charAt(0).toUpperCase()}
              </div>
            )}
            <div className={`flex flex-col min-w-0 flex-1 ${isSidebarCollapsed ? "lg:hidden" : ""}`}>
              <div className="flex items-center justify-between gap-1.5">
                <span className="text-[12px] font-bold text-[#0F172A] truncate">{authUser.full_name}</span>
                <span className={`px-1.5 py-0.5 rounded-md text-[9px] font-mono font-bold uppercase tracking-wider shrink-0 ${roleConfig.colors.pillClass}`}>
                  {roleConfig.shortLabel}
                </span>
              </div>
              <span className="text-[10px] text-slate-500 font-mono truncate">{authUser.email}</span>
            </div>
          </div>
          )}
          <button
            onClick={handleSignOut}
            title="Sign out"
            className={`flex w-full items-center gap-2.5 px-3 py-1.5 rounded-xl text-[12.5px] font-medium text-slate-600 hover:text-red-600 hover:bg-red-50 transition-colors cursor-pointer ${isSidebarCollapsed ? "lg:justify-center lg:px-0" : ""}`}
          >
            <LogOut size={14} className="shrink-0 text-slate-400" />
            <span className={isSidebarCollapsed ? "lg:hidden" : ""}>Sign out</span>
          </button>
        </div>
      </aside>

      {/* Main Content Area */}
      <main className="flex-1 flex flex-col h-screen overflow-hidden bg-white">
        {/* Top Header */}
        <header className="h-14 border-b border-slate-100 bg-white flex items-center justify-between px-4 sm:px-6 relative z-30">
            
            {/* App Switcher Dropdown */}
            <div className="relative">
              {!navLoaded ? (
                <div className="h-8 w-40 rounded-lg bg-slate-100 animate-pulse" />
              ) : (
              <button 
                onClick={() => setIsDropdownOpen(!isDropdownOpen)}
                className="flex items-center gap-1.5 text-slate-600 text-[13px] hover:text-[#0F172A] transition-colors px-2.5 py-1.5 rounded-lg hover:bg-slate-100 border border-transparent hover:border-slate-200"
              >
                <span className="text-slate-500 font-medium">{currentWorkspace ? currentWorkspace.name : "New Account"}</span>
                <span className="text-slate-300">/</span> 
                <span className="font-semibold text-[#0F172A]">{currentApp ? currentApp.name : "Setup"}</span>
                {currentApp && currentApp.role && (
                  <span className="ml-1 px-1.5 py-0.5 rounded text-[9.5px] bg-slate-100 text-slate-700 border border-slate-200 uppercase tracking-wider font-bold">
                    {currentApp.role}
                  </span>
                )}
                <ChevronDown size={12} className="ml-0.5 text-slate-400" />
              </button>
              )}

              {isDropdownOpen && (
                <>
                  <div className="fixed inset-0 z-10" onClick={() => setIsDropdownOpen(false)}></div>
                  <div className="absolute top-full left-0 mt-2 w-64 bg-white border border-slate-200 rounded-xl shadow-xl overflow-hidden z-20">
                    
                    {/* Workspaces Section */}
                    <div className="p-1.5 border-b border-slate-100">
                      <div className="px-2.5 py-1.5 text-[10px] font-bold text-slate-400 tracking-wider flex items-center justify-between uppercase">
                        WORKSPACES
                        <button onClick={() => { setIsDropdownOpen(false); setNewName(""); setShowWorkspaceModal(true); }} className="hover:text-[#0F172A] p-0.5 hover:bg-slate-100 rounded"><Plus size={12} /></button>
                      </div>
                      <button
                        onClick={() => switchWorkspace("personal")}
                        className="w-full text-left px-2.5 py-1.5 text-[13px] hover:bg-slate-50 flex items-center justify-between group transition-colors rounded-md"
                      >
                        <span className="flex items-center gap-2 text-[#0F172A]"><Folder size={12} className="text-slate-400"/> Personal</span>
                        {!currentWorkspaceId && workspaces.length === 0 && <Check size={12} className="text-[#111214]" />}
                      </button>
                      {workspaces.map(w => (
                        <button
                          key={w.id}
                          onClick={() => switchWorkspace(w.id)}
                          className="w-full text-left px-2.5 py-1.5 text-[13px] hover:bg-slate-50 flex items-center justify-between group transition-colors rounded-md"
                        >
                          <span className="flex items-center gap-2 text-[#0F172A]"><Folder size={12} className="text-slate-400"/> {w.name}</span>
                          {currentWorkspace?.id === w.id && <Check size={12} className="text-[#111214]" />}
                        </button>
                      ))}
                    </div>

                    {/* Apps Section */}
                    <div className="p-1.5">
                      <div className="px-2.5 py-1.5 text-[10px] font-bold text-slate-400 tracking-wider flex items-center justify-between uppercase">
                        APPS IN {currentWorkspace ? currentWorkspace.name.toUpperCase() : "PERSONAL"}
                        <button onClick={() => { setIsDropdownOpen(false); setNewName(""); setShowAppModal(true); }} className="hover:text-[#0F172A] p-0.5 hover:bg-slate-100 rounded"><Plus size={12} /></button>
                      </div>
                      {displayedApps.map(app => (
                        <button
                          key={app.id}
                          onClick={() => { switchApp(app.id); setIsDropdownOpen(false); }}
                          className={`w-full text-left px-2.5 py-1.5 text-[13px] hover:bg-slate-50 flex items-center justify-between group transition-colors rounded-md ${app.id === (currentApp?.id) ? 'bg-slate-50 font-semibold text-[#0F172A]' : 'text-slate-700'}`}
                        >
                          <span className="flex items-center gap-2">
                            <Box size={13} className={app.id === (currentApp?.id) ? 'text-[#111214]' : 'text-slate-400'} /> {app.name}
                          </span>
                          {app.id === (currentApp?.id) && <Check size={13} className="text-[#111214]" />}
                        </button>
                      ))}
                    </div>

                  </div>
                </>
              )}
            </div>

            <div className="flex items-center gap-2 sm:gap-2.5">
                {/* Development / Production Top Switcher */}
                <div className="flex bg-slate-100 p-0.5 rounded-xl border border-slate-200 text-[11px] font-bold">
                  <button
                    type="button"
                    onClick={() => handleSwitchTopEnv("development")}
                    className={`px-2.5 py-1 rounded-lg transition-all cursor-pointer ${
                      topEnv === "development"
                        ? "bg-[#111214] text-white shadow-2xs"
                        : "text-slate-600 hover:text-[#111214]"
                    }`}
                  >
                    Development
                  </button>
                  <button
                    type="button"
                    onClick={() => handleSwitchTopEnv("production")}
                    className={`px-2.5 py-1 rounded-lg transition-all cursor-pointer ${
                      topEnv === "production"
                        ? "bg-[#111214] text-white shadow-2xs"
                        : "text-slate-600 hover:text-[#111214]"
                    }`}
                  >
                    Production
                  </button>
                </div>

                {/* Connect Button in Topbar */}
                <button
                  type="button"
                  onClick={() => setConnectModalOpen(true)}
                  className="inline-flex items-center gap-1.5 px-2.5 py-1.5 rounded-lg border border-slate-200 bg-white hover:bg-slate-50 text-[11.5px] font-bold text-[#111214] transition-colors cursor-pointer shadow-2xs"
                >
                  <Plug size={13} />
                  <span className="hidden sm:inline">Connect</span>
                </button>

                {/* Active Role Badge in Topbar */}
                <div
                  title={roleConfig.description}
                  className={`hidden md:inline-flex items-center gap-1.5 px-2.5 py-1 rounded-full text-[11px] font-semibold tracking-wide ${roleConfig.colors.pillClass}`}
                >
                  <span className={`w-1.5 h-1.5 rounded-full ${roleConfig.colors.dotClass}`} />
                  <span>{roleConfig.label}</span>
                </div>

                {/* Command Palette Trigger Pill */}
                <button
                  type="button"
                  onClick={() => {
                    const event = new KeyboardEvent('keydown', { key: 'k', metaKey: true, ctrlKey: true });
                    window.dispatchEvent(event);
                  }}
                  className="hidden sm:flex items-center gap-2 px-3 py-1.5 rounded-lg border border-slate-200 bg-slate-50/80 hover:bg-slate-100/80 text-xs text-slate-500 font-medium transition-colors"
                >
                  <span>Quick search...</span>
                  <kbd className="px-1.5 py-0.5 rounded bg-white border border-slate-200 text-[10px] font-mono text-slate-400 font-bold shadow-2xs">
                    ⌘K
                  </kbd>
                </button>

                {/* Notifications Dropdown */}
                <div className="relative">
                  <button 
                    onClick={() => setIsNotificationsOpen(!isNotificationsOpen)}
                    className="w-8 h-8 rounded-full bg-white border border-slate-200 flex items-center justify-center hover:border-slate-300 hover:bg-slate-50 transition-all cursor-pointer relative shadow-xs"
                    title="Notifications"
                  >
                    <Bell size={15} className="text-slate-600" />
                    {notifications.filter(n => !n.is_read).length > 0 && (
                      <span className="absolute top-1 right-1 w-2 h-2 bg-[#111214] rounded-full ring-2 ring-white"></span>
                    )}
                  </button>
                  {isNotificationsOpen && (
                    <>
                      <div className="fixed inset-0 z-10" onClick={() => setIsNotificationsOpen(false)}></div>
                      <div className="absolute top-full right-0 mt-2 w-80 bg-white border border-slate-200 rounded-xl shadow-2xl overflow-hidden z-20 flex flex-col max-h-[400px]">
                        <div className="p-3 border-b border-slate-100 flex justify-between items-center bg-slate-50">
                          <span className="text-xs font-semibold text-[#0F172A]">Notifications</span>
                          {notifications.some(n => !n.is_read) && (
                            <button onClick={markAllNotificationsAsRead} className="text-[10px] text-[#111214] hover:underline font-medium">Mark all read</button>
                          )}
                        </div>
                        <div className="overflow-y-auto flex-1 p-2 space-y-1">
                          {notifications.length === 0 ? (
                            <div className="p-6 text-center text-xs text-slate-500">No notifications right now</div>
                          ) : (
                            notifications.map(notif => (
                              <div 
                                key={notif.id} 
                                onClick={() => markNotificationAsRead(notif.id)}
                                className={`p-3 rounded-lg cursor-pointer transition-colors flex gap-3 ${notif.is_read ? 'opacity-60 hover:bg-slate-50' : 'bg-slate-50 hover:bg-slate-100/80 border border-slate-200/60'}`}
                              >
                                {!notif.is_read && <div className="w-1.5 h-1.5 rounded-full bg-[#111214] shrink-0 mt-1.5"></div>}
                                <div className={notif.is_read ? 'ml-4' : ''}>
                                  <div className="text-[13px] text-[#0F172A] font-semibold mb-1 leading-tight">{notif.title}</div>
                                  <div className="text-[11px] text-slate-600 leading-snug">{notif.message}</div>
                                  <div className="text-[9px] text-slate-400 mt-2 font-medium">{new Date(notif.created_at).toLocaleString()}</div>
                                </div>
                              </div>
                            ))
                          )}
                        </div>
                      </div>
                    </>
                  )}
                </div>

                <Link
                  href={settingsAllowed ? "/settings" : defaultRoute}
                  title={`${authUser.full_name} (${roleConfig.label})`}
                  className="flex items-center gap-2 pl-1 pr-2.5 py-1 rounded-full border border-slate-200 bg-white hover:border-slate-300 hover:bg-slate-50 transition-all cursor-pointer shadow-xs"
                >
                  {authUser.avatar_url ? (
                    <img
                      src={authUser.avatar_url}
                      alt={authUser.full_name}
                      className="w-6 h-6 rounded-full object-cover border border-slate-200"
                    />
                  ) : (
                    <div className="w-6 h-6 rounded-full bg-[#111214] text-white text-[10px] font-bold flex items-center justify-center shrink-0">
                      {(authUser.full_name || authUser.email || "U").charAt(0).toUpperCase()}
                    </div>
                  )}
                  <span className="hidden lg:inline text-[12px] font-semibold text-[#111214] max-w-[120px] truncate">
                    {authUser.full_name}
                  </span>
                </Link>
            </div>
        </header>

        <div className="flex-1 overflow-y-auto bg-[#F8FAFC] p-4 sm:p-6 lg:p-8 relative">
          {routeAllowed ? (
            children
          ) : (
            <div className="min-h-[70vh] flex items-center justify-center p-4">
              <div className="max-w-md w-full bg-white border border-slate-200 rounded-2xl p-8 shadow-sm text-center">
                <div className="w-12 h-12 rounded-2xl bg-[#111214] text-white flex items-center justify-center mx-auto mb-5 shadow-xs">
                  <ShieldAlert size={24} />
                </div>
                <div className="inline-flex items-center gap-1.5 px-2.5 py-1 rounded-full text-[11px] font-semibold mb-3 border border-[#111214]/25 bg-[#111214]/10 text-[#111214]">
                  ACCESS RESTRICTED
                </div>
                <h1 className="text-xl font-bold text-[#111214] mb-2">
                  Permission Required
                </h1>
                <p className="text-sm text-slate-600 leading-relaxed mb-5">
                  Your active role{" "}
                  <span className={`inline-flex items-center px-2 py-0.5 rounded-md text-xs font-semibold ${roleConfig.colors.pillClass}`}>
                    {roleConfig.label}
                  </span>{" "}
                  does not have access to <span className="font-mono text-xs text-[#111214] bg-slate-100 px-1.5 py-0.5 rounded">{pathname}</span>.
                </p>
                <Link
                  href={defaultRoute}
                  className="inline-flex items-center justify-center gap-2 px-4 py-2.5 rounded-xl bg-[#111214] hover:bg-slate-800 text-white text-sm font-semibold transition-colors"
                >
                  <ArrowLeft size={16} />
                  Return to Dashboard
                </Link>
              </div>
            </div>
          )}

          {/* Premium UI Components */}
          <CommandPalette />
          <Toaster theme="light" position="bottom-right" toastOptions={{
            style: {
              background: '#FFFFFF',
              border: '1px solid #E2E8F0',
              color: '#0F172A',
            }
          }} />

          {/* Creation Modals */}
          {showWorkspaceModal && (
            <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-black/40 backdrop-blur-sm">
              <div className="bg-white border border-slate-200 rounded-xl w-full max-w-sm p-5 shadow-2xl">
                <h2 className="text-[15px] font-semibold text-[#0F172A] mb-4">Create workspace</h2>
                <input 
                  type="text" 
                  placeholder="Workspace Name"
                  value={newName}
                  onChange={e => setNewName(e.target.value)}
                  className="w-full bg-white border border-slate-200 text-[#0F172A] rounded-lg py-2 px-3 mb-5 outline-none focus:border-[#111214] text-sm placeholder:text-slate-400"
                  autoFocus
                />
                <div className="flex justify-end gap-2">
                  <button onClick={() => setShowWorkspaceModal(false)} className="px-3 py-1.5 text-[13px] text-slate-600 hover:text-slate-900 transition">Cancel</button>
                  <button onClick={createWorkspace} className="px-3.5 py-1.5 bg-[#0F172A] hover:bg-slate-800 text-white rounded-lg text-[13px] font-medium transition">Create</button>
                </div>
              </div>
            </div>
          )}

          {showAppModal && (
            <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-black/40 backdrop-blur-sm">
              <div className="bg-white border border-slate-200 rounded-xl w-full max-w-sm p-5 shadow-2xl">
                <h2 className="text-[15px] font-semibold text-[#0F172A] mb-4">Create new app</h2>
                <input 
                  type="text" 
                  placeholder="App Name"
                  value={newName}
                  onChange={e => setNewName(e.target.value)}
                  className="w-full bg-white border border-slate-200 text-[#0F172A] rounded-lg py-2 px-3 mb-3 outline-none focus:border-[#111214] text-sm placeholder:text-slate-400"
                  autoFocus
                />
                <input 
                  type="url" 
                  placeholder="URL (Optional)"
                  value={newUrl}
                  onChange={e => setNewUrl(e.target.value)}
                  className="w-full bg-white border border-slate-200 text-[#0F172A] rounded-lg py-2 px-3 mb-5 outline-none focus:border-[#111214] text-sm placeholder:text-slate-400"
                />
                <div className="flex justify-end gap-2">
                  <button onClick={() => { setShowAppModal(false); setNewUrl(""); }} className="px-3 py-1.5 text-[13px] text-slate-600 hover:text-slate-900 transition">Cancel</button>
                  <button onClick={createApp} className="px-3.5 py-1.5 bg-[#0F172A] hover:bg-slate-800 text-white rounded-lg text-[13px] font-medium transition">Create App</button>
                </div>
              </div>
            </div>
          )}
          {connectModalOpen && (
            <div className="fixed inset-0 z-50 bg-black/40 backdrop-blur-xs flex items-center justify-center p-4">
              <div className="bg-white border border-slate-200 rounded-2xl max-w-2xl w-full p-6 shadow-2xl max-h-[90vh] overflow-y-auto">
                <div className="flex items-center justify-between gap-3 pb-4 mb-4 border-b border-slate-100">
                  <div>
                    <h2 className="text-lg font-extrabold text-[#111214]">
                      Connect Backend &amp; Agent ({currentApp ? currentApp.name : "App"})
                    </h2>
                    <p className="text-xs text-slate-500 mt-0.5">
                      Install the BREXAL server agent, backend error SDK, or OpenTelemetry variables in your project.
                    </p>
                  </div>
                  <button
                    type="button"
                    onClick={() => setConnectModalOpen(false)}
                    className="p-2 rounded-lg text-slate-400 hover:text-[#111214] hover:bg-slate-100 cursor-pointer"
                  >
                    <X size={16} />
                  </button>
                </div>
                <AgentConnectGuide
                  appName={currentApp ? currentApp.name : "MyApp"}
                  devKey={currentApp?.dev_api_key || currentApp?.client_key || ""}
                  prodKey={currentApp?.prod_api_key || currentApp?.client_key || ""}
                  defaultEnvironment={topEnv}
                />
              </div>
            </div>
          )}
        </div>
      </main>
    </div>
  );
}
