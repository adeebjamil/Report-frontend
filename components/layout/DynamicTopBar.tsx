"use client";

import { Bell, Search, Command, LogOut, Folder, Calendar, Lightbulb, Rocket, Bug, Settings, Loader2, ArrowRight, X } from "lucide-react";
import { usePathname, useRouter } from "next/navigation";
import { useAuth } from "../../lib/auth-store";
import { useNotificationStore } from "../../lib/notification-store";
import Avatar from "../ui/Avatar";
import { useState, useEffect, useRef } from "react";
import { projectsApi, promptsApi, meetingsApi, activityApi, type Project, type Prompt, type Meeting, type ActivityLog } from "../../lib/api";

const PAGE_TITLES: Record<string, { title: string; subtitle: string }> = {
  "/dashboard":   { title: "Dashboard",        subtitle: "Engineering intelligence overview" },
  "/projects":    { title: "Projects",          subtitle: "Manage your active projects" },
  "/prompts":     { title: "AI Prompt Library", subtitle: "Your reusable prompt memory bank" },
  "/meetings":    { title: "Meeting Logs",      subtitle: "Decisions & action items" },
  "/deployments": { title: "Deployments",       subtitle: "Deployment history & status" },
  "/analytics":   { title: "Analytics",         subtitle: "Engineering insights & trends" },
  "/architecture":{ title: "Architecture",      subtitle: "System design canvas" },
};

function formatTimeAgo(dateString: string): string {
  const now = new Date();
  const date = new Date(dateString);
  const diffMs = now.getTime() - date.getTime();
  const diffMins = Math.floor(diffMs / 60000);
  if (diffMins < 1) return "Just now";
  if (diffMins < 60) return `${diffMins}m ago`;
  const diffHours = Math.floor(diffMins / 60);
  if (diffHours < 24) return `${diffHours}h ago`;
  const diffDays = Math.floor(diffHours / 24);
  if (diffDays === 1) return "Yesterday";
  return `${diffDays}d ago`;
}

function getNotificationIcon(type: string) {
  switch (type) {
    case "project_created":
      return <div style={{ background: "rgba(37,99,235,0.1)", color: "#2563EB", padding: 8, borderRadius: 8 }}><Folder size={15} /></div>;
    case "meeting_logged":
      return <div style={{ background: "rgba(16,185,129,0.1)", color: "#10B981", padding: 8, borderRadius: 8 }}><Calendar size={15} /></div>;
    case "prompt_saved":
      return <div style={{ background: "rgba(249,115,22,0.1)", color: "#F97316", padding: 8, borderRadius: 8 }}><Lightbulb size={15} /></div>;
    case "deploy":
    case "deployment":
      return <div style={{ background: "rgba(99,102,241,0.1)", color: "#6366F1", padding: 8, borderRadius: 8 }}><Rocket size={15} /></div>;
    case "bug_fixed":
      return <div style={{ background: "rgba(239,68,68,0.1)", color: "#EF4444", padding: 8, borderRadius: 8 }}><Bug size={15} /></div>;
    default:
      return <div style={{ background: "rgba(100,116,139,0.1)", color: "#64748B", padding: 8, borderRadius: 8 }}><Settings size={15} /></div>;
  }
}

export default function DynamicTopBar() {
  const pathname = usePathname();
  const router = useRouter();
  const { user, logout } = useAuth();
  const [showMenu, setShowMenu] = useState(false);
  const info = PAGE_TITLES[pathname] ?? { title: "DevBrain", subtitle: "" };

  // Notifications State Management
  const {
    notifications,
    unreadCount,
    isLoading: loadingNotifications,
    fetchNotifications,
    markAllAsRead,
    initializeSocket,
    disconnectSocket
  } = useNotificationStore();

  const [showNotifications, setShowNotifications] = useState(false);

  // Search States
  const [isSearchOpen, setIsSearchOpen] = useState(false);
  const [searchQuery, setSearchQuery] = useState("");
  const [loadingSearch, setLoadingSearch] = useState(false);
  const [allData, setAllData] = useState<{ projects: Project[]; prompts: Prompt[]; meetings: Meeting[] }>({
    projects: [],
    prompts: [],
    meetings: [],
  });

  const searchInputRef = useRef<HTMLInputElement>(null);
  const notifRef = useRef<HTMLDivElement>(null);

  // Keyboard shortcut Ctrl+K / Cmd+K
  useEffect(() => {
    const handleKeyDown = (e: KeyboardEvent) => {
      if ((e.metaKey || e.ctrlKey) && e.key.toLowerCase() === "k") {
        e.preventDefault();
        if (isSearchOpen) {
          setIsSearchOpen(false);
        } else {
          handleOpenSearch();
        }
      }
      if (e.key === "Escape") {
        setIsSearchOpen(false);
      }
    };
    window.addEventListener("keydown", handleKeyDown);
    return () => window.removeEventListener("keydown", handleKeyDown);
  }, [isSearchOpen]);

  // Click outside to close notifications dropdown
  useEffect(() => {
    const handleClickOutside = (e: MouseEvent) => {
      if (notifRef.current && !notifRef.current.contains(e.target as Node)) {
        setShowNotifications(false);
      }
    };
    window.addEventListener("mousedown", handleClickOutside);
    return () => window.removeEventListener("mousedown", handleClickOutside);
  }, []);

  // Fetch initial notifications and initialize real-time connection between Admin & Employees
  useEffect(() => {
    if (user) {
      fetchNotifications(25);
      initializeSocket(user.id);
    }
    return () => {
      disconnectSocket();
    };
  }, [user, fetchNotifications, initializeSocket, disconnectSocket]);

  const handleOpenSearch = async () => {
    setIsSearchOpen(true);
    setSearchQuery("");
    setLoadingSearch(true);
    try {
      const [projRes, promptRes, meetRes] = await Promise.all([
        projectsApi.list(),
        promptsApi.list(),
        meetingsApi.list(),
      ]);
      setAllData({
        projects: projRes.data || [],
        prompts: promptRes.data || [],
        meetings: meetRes.data || [],
      });
    } catch (err) {
      console.error("Search data fetch failed:", err);
    } finally {
      setLoadingSearch(false);
      setTimeout(() => searchInputRef.current?.focus(), 80);
    }
  };

  const handleToggleNotifications = async () => {
    setShowNotifications(!showNotifications);
    if (!showNotifications) {
      markAllAsRead();
      // Instantly refresh the feed to pull the latest state
      fetchNotifications(25);
    }
  };

  const handleResultClick = (path: string) => {
    setIsSearchOpen(false);
    router.push(path);
  };

  // Local Search Filtering
  const filteredProjects = allData.projects.filter(
    (p) =>
      p.name.toLowerCase().includes(searchQuery.toLowerCase()) ||
      p.description?.toLowerCase().includes(searchQuery.toLowerCase()) ||
      p.stack.toLowerCase().includes(searchQuery.toLowerCase())
  );

  const filteredPrompts = allData.prompts.filter(
    (p) =>
      p.title.toLowerCase().includes(searchQuery.toLowerCase()) ||
      p.content.toLowerCase().includes(searchQuery.toLowerCase()) ||
      p.category.toLowerCase().includes(searchQuery.toLowerCase())
  );

  const filteredMeetings = allData.meetings.filter(
    (m) =>
      m.title.toLowerCase().includes(searchQuery.toLowerCase()) ||
      m.notes?.toLowerCase().includes(searchQuery.toLowerCase()) ||
      m.attendees?.toLowerCase().includes(searchQuery.toLowerCase())
  );

  const hasAnyResults =
    filteredProjects.length > 0 || filteredPrompts.length > 0 || filteredMeetings.length > 0;

  return (
    <header style={{
      height: 60, display: "flex", alignItems: "center",
      justifyContent: "space-between", padding: "0 28px",
      borderBottom: "1px solid #E2E8F0", background: "#FFFFFF",
      flexShrink: 0, gap: 16,
      boxShadow: "0 1px 3px rgba(15,23,42,0.06)",
      position: "relative",
    }}>
      {/* Title block */}
      <div style={{ minWidth: 0 }}>
        <h1 style={{ fontSize: 16, fontWeight: 700, color: "#0F172A", letterSpacing: "-0.02em", whiteSpace: "nowrap" }}>{info.title}</h1>
        {info.subtitle && <p style={{ fontSize: 11.5, color: "#94A3B8", marginTop: -1 }}>{info.subtitle}</p>}
      </div>

      {/* Clickable Search Trigger */}
      <div style={{ flex: 1, maxWidth: 400 }}>
        <div 
          onClick={handleOpenSearch}
          style={{
            display: "flex", alignItems: "center", gap: 8,
            background: "#F8FAFC", border: "1px solid #E2E8F0",
            borderRadius: 8, padding: "7px 12px", cursor: "text",
            transition: "border-color 0.15s ease, box-shadow 0.15s ease",
          }}
          onMouseEnter={(e) => {
            e.currentTarget.style.borderColor = "#CBD5E1";
            e.currentTarget.style.boxShadow = "0 2px 4px rgba(15,23,42,0.02)";
          }}
          onMouseLeave={(e) => {
            e.currentTarget.style.borderColor = "#E2E8F0";
            e.currentTarget.style.boxShadow = "none";
          }}
        >
          <Search size={13} color="#94A3B8" />
          <span style={{ fontSize: 13, color: "#94A3B8", flex: 1, userSelect: "none" }}>Search projects, prompts, meetings...</span>
          <div style={{ display: "flex", alignItems: "center", gap: 2, background: "#F1F5F9", border: "1px solid #E2E8F0", borderRadius: 4, padding: "1px 6px" }}>
            <Command size={9} color="#94A3B8" /><span style={{ fontSize: 10, color: "#94A3B8", fontWeight: 600 }}>K</span>
          </div>
        </div>
      </div>

      {/* Right Side Actions */}
      <div style={{ display: "flex", alignItems: "center", gap: 8, flexShrink: 0 }}>
        
        {/* User Account Menu */}
        <div style={{ position: "relative" }}>
          <button
            onClick={() => setShowMenu((v) => !v)}
            style={{ display: "flex", alignItems: "center", gap: 8, padding: "4px 10px 4px 4px", borderRadius: 10, border: "1px solid #E2E8F0", background: "#F8FAFC", cursor: "pointer" }}
          >
            <Avatar name={user?.name} role={user?.role} size={28} />
            <span style={{ fontSize: 13, fontWeight: 600, color: "#0F172A" }}>{user?.name?.split(" ")[0] ?? "User"}</span>
          </button>

          {showMenu && (
            <>
              <div onClick={() => setShowMenu(false)} style={{ position: "fixed", inset: 0, zIndex: 99 }} />
              <div style={{ position: "absolute", right: 0, top: "calc(100% + 6px)", width: 200, background: "#FFFFFF", borderRadius: 10, border: "1px solid #E2E8F0", boxShadow: "0 8px 24px rgba(15,23,42,0.12)", zIndex: 100, overflow: "hidden" }}>
                <div style={{ padding: "12px 14px", borderBottom: "1px solid #F1F5F9" }}>
                  <div style={{ fontWeight: 600, fontSize: 13, color: "#0F172A" }}>{user?.name}</div>
                  <div style={{ fontSize: 11.5, color: "#94A3B8", marginTop: 2 }}>{user?.email}</div>
                </div>
                <button
                  onClick={() => { setShowMenu(false); logout(); }}
                  style={{ width: "100%", padding: "10px 14px", display: "flex", alignItems: "center", gap: 8, background: "none", border: "none", cursor: "pointer", color: "#DC2626", fontSize: 13, fontWeight: 500 }}
                >
                  <LogOut size={14} /> Sign out
                </button>
              </div>
            </>
          )}
        </div>
      </div>

      {/* ──────────────────────────────────────────────────────── */}
      {/* COMMAND PALETTE SEARCH MODAL OVERLAY */}
      {/* ──────────────────────────────────────────────────────── */}
      {isSearchOpen && (
        <div style={{
          position: "fixed", inset: 0, 
          background: "rgba(15, 23, 42, 0.35)",
          backdropFilter: "blur(4px)",
          WebkitBackdropFilter: "blur(4px)",
          display: "flex", alignItems: "flex-start", justifyContent: "center",
          paddingTop: 80, zIndex: 99999,
        }}>
          {/* Modal Backdrop closer */}
          <div onClick={() => setIsSearchOpen(false)} style={{ position: "absolute", inset: 0 }} />

          {/* Modal Box */}
          <div style={{
            position: "relative", width: "100%", maxWidth: 620,
            background: "#FFFFFF", borderRadius: 16,
            border: "1px solid #E2E8F0",
            boxShadow: "0 25px 50px -12px rgba(15,23,42,0.25)",
            overflow: "hidden", display: "flex", flexDirection: "column",
            maxHeight: 520, animation: "scaleUp 0.15s ease-out"
          }}>
            {/* Input Header */}
            <div style={{ display: "flex", alignItems: "center", gap: 12, padding: "14px 18px", borderBottom: "1px solid #F1F5F9" }}>
              <Search size={18} color="#64748B" />
              <input
                ref={searchInputRef}
                type="text"
                placeholder="Type to search projects, prompts, or meeting logs..."
                value={searchQuery}
                onChange={(e) => setSearchQuery(e.target.value)}
                style={{
                  flex: 1, border: "none", outline: "none",
                  fontSize: 14.5, color: "#0F172A", fontWeight: 500,
                  background: "transparent",
                }}
              />
              <button 
                onClick={() => setIsSearchOpen(false)}
                style={{ background: "#F1F5F9", border: "none", padding: 4, borderRadius: 6, cursor: "pointer", color: "#64748B" }}
              >
                <X size={14} />
              </button>
            </div>

            {/* Content Results */}
            <div style={{ flex: 1, overflowY: "auto", padding: "14px 18px" }}>
              {loadingSearch ? (
                <div style={{ display: "flex", flexDirection: "column", alignItems: "center", justifyContent: "center", padding: 40, gap: 10, color: "#64748B" }}>
                  <Loader2 size={24} className="animate-spin" style={{ color: "#2563EB" }} />
                  <span style={{ fontSize: 13, fontWeight: 500 }}>Indexing search repository...</span>
                </div>
              ) : !searchQuery ? (
                <div>
                  <h4 style={{ fontSize: 11, fontWeight: 700, color: "#94A3B8", textTransform: "uppercase", letterSpacing: "0.05em", marginBottom: 12 }}>Suggestions</h4>
                  <div style={{ display: "flex", flexDirection: "column", gap: 6 }}>
                    <div 
                      onClick={() => handleResultClick("/projects")}
                      style={{ display: "flex", alignItems: "center", gap: 10, padding: "8px 12px", borderRadius: 8, cursor: "pointer", background: "#F8FAFC", color: "#334155", fontSize: 13, fontWeight: 600 }}
                    >
                      <Folder size={15} color="#2563EB" /> Manage Active Projects
                    </div>
                    <div 
                      onClick={() => handleResultClick("/prompts")}
                      style={{ display: "flex", alignItems: "center", gap: 10, padding: "8px 12px", borderRadius: 8, cursor: "pointer", background: "#F8FAFC", color: "#334155", fontSize: 13, fontWeight: 600 }}
                    >
                      <Lightbulb size={15} color="#F97316" /> Reuse Engineering Prompts
                    </div>
                    <div 
                      onClick={() => handleResultClick("/meetings")}
                      style={{ display: "flex", alignItems: "center", gap: 10, padding: "8px 12px", borderRadius: 8, cursor: "pointer", background: "#F8FAFC", color: "#334155", fontSize: 13, fontWeight: 600 }}
                    >
                      <Calendar size={15} color="#10B981" /> Search Meeting Actions & Decisions
                    </div>
                  </div>
                </div>
              ) : !hasAnyResults ? (
                <div style={{ padding: "40px 20px", textAlign: "center", color: "#64748B" }}>
                  <Search size={28} style={{ margin: "0 auto 12px", strokeWidth: 1.5, opacity: 0.6 }} />
                  <p style={{ fontSize: 13.5, fontWeight: 600 }}>No results found for "{searchQuery}"</p>
                  <p style={{ fontSize: 11.5, color: "#94A3B8", marginTop: 4 }}>Try checking spelling or type another keyword.</p>
                </div>
              ) : (
                <div style={{ display: "flex", flexDirection: "column", gap: 18 }}>
                  
                  {/* PROJECTS MATCHES */}
                  {filteredProjects.length > 0 && (
                    <div>
                      <h4 style={{ fontSize: 11, fontWeight: 700, color: "#7C3AED", textTransform: "uppercase", letterSpacing: "0.05em", marginBottom: 8, display: "flex", alignItems: "center", gap: 6 }}>
                        📁 Projects ({filteredProjects.length})
                      </h4>
                      <div style={{ display: "flex", flexDirection: "column", gap: 6 }}>
                        {filteredProjects.map((p) => (
                          <div
                            key={p.id}
                            onClick={() => handleResultClick(`/projects`)}
                            style={{
                              padding: "10px 12px", borderRadius: 8, border: "1px solid #F1F5F9",
                              cursor: "pointer", display: "flex", justifyContent: "space-between", alignItems: "center",
                              transition: "all 0.15s ease",
                            }}
                            onMouseEnter={(e) => {
                              e.currentTarget.style.borderColor = "#E2E8F0";
                              e.currentTarget.style.background = "#F8FAFC";
                            }}
                            onMouseLeave={(e) => {
                              e.currentTarget.style.borderColor = "#F1F5F9";
                              e.currentTarget.style.background = "transparent";
                            }}
                          >
                            <div>
                              <span style={{ fontSize: 13, fontWeight: 700, color: "#0F172A" }}>{p.name}</span>
                              <p style={{ fontSize: 11.5, color: "#64748B", marginTop: 2 }}>{p.description || "No description provided."}</p>
                            </div>
                            <ArrowRight size={13} color="#94A3B8" />
                          </div>
                        ))}
                      </div>
                    </div>
                  )}

                  {/* PROMPTS MATCHES */}
                  {filteredPrompts.length > 0 && (
                    <div>
                      <h4 style={{ fontSize: 11, fontWeight: 700, color: "#F97316", textTransform: "uppercase", letterSpacing: "0.05em", marginBottom: 8, display: "flex", alignItems: "center", gap: 6 }}>
                        💡 Prompts ({filteredPrompts.length})
                      </h4>
                      <div style={{ display: "flex", flexDirection: "column", gap: 6 }}>
                        {filteredPrompts.map((pr) => (
                          <div
                            key={pr.id}
                            onClick={() => handleResultClick(`/prompts`)}
                            style={{
                              padding: "10px 12px", borderRadius: 8, border: "1px solid #F1F5F9",
                              cursor: "pointer", display: "flex", justifyContent: "space-between", alignItems: "center",
                              transition: "all 0.15s ease",
                            }}
                            onMouseEnter={(e) => {
                              e.currentTarget.style.borderColor = "#E2E8F0";
                              e.currentTarget.style.background = "#F8FAFC";
                            }}
                            onMouseLeave={(e) => {
                              e.currentTarget.style.borderColor = "#F1F5F9";
                              e.currentTarget.style.background = "transparent";
                            }}
                          >
                            <div>
                              <span style={{ fontSize: 13, fontWeight: 700, color: "#0F172A" }}>{pr.title}</span>
                              <p style={{ fontSize: 11.5, color: "#64748B", marginTop: 2, whiteSpace: "nowrap", overflow: "hidden", textOverflow: "ellipsis", maxWidth: 450 }}>
                                {pr.content}
                              </p>
                            </div>
                            <ArrowRight size={13} color="#94A3B8" />
                          </div>
                        ))}
                      </div>
                    </div>
                  )}

                  {/* MEETINGS MATCHES */}
                  {filteredMeetings.length > 0 && (
                    <div>
                      <h4 style={{ fontSize: 11, fontWeight: 700, color: "#10B981", textTransform: "uppercase", letterSpacing: "0.05em", marginBottom: 8, display: "flex", alignItems: "center", gap: 6 }}>
                        🗓️ Meetings ({filteredMeetings.length})
                      </h4>
                      <div style={{ display: "flex", flexDirection: "column", gap: 6 }}>
                        {filteredMeetings.map((m) => (
                          <div
                            key={m.id}
                            onClick={() => handleResultClick(`/meetings`)}
                            style={{
                              padding: "10px 12px", borderRadius: 8, border: "1px solid #F1F5F9",
                              cursor: "pointer", display: "flex", justifyContent: "space-between", alignItems: "center",
                              transition: "all 0.15s ease",
                            }}
                            onMouseEnter={(e) => {
                              e.currentTarget.style.borderColor = "#E2E8F0";
                              e.currentTarget.style.background = "#F8FAFC";
                            }}
                            onMouseLeave={(e) => {
                              e.currentTarget.style.borderColor = "#F1F5F9";
                              e.currentTarget.style.background = "transparent";
                            }}
                          >
                            <div>
                              <span style={{ fontSize: 13, fontWeight: 700, color: "#0F172A" }}>{m.title}</span>
                              <p style={{ fontSize: 11.5, color: "#64748B", marginTop: 2 }}>Type: {m.type} • Date: {new Date(m.date).toLocaleDateString()}</p>
                            </div>
                            <ArrowRight size={13} color="#94A3B8" />
                          </div>
                        ))}
                      </div>
                    </div>
                  )}

                </div>
              )}
            </div>

            {/* Search Footer info */}
            <div style={{ padding: "10px 18px", borderTop: "1px solid #F1F5F9", background: "#F8FAFC", display: "flex", justifyContent: "space-between", alignItems: "center" }}>
              <span style={{ fontSize: 10.5, color: "#94A3B8" }}>
                Use <kbd style={{ background: "#FFFFFF", border: "1px solid #CBD5E1", borderRadius: 4, padding: "1px 4px", fontSize: 9 }}>↑↓</kbd> to navigate, <kbd style={{ background: "#FFFFFF", border: "1px solid #CBD5E1", borderRadius: 4, padding: "1px 4px", fontSize: 9 }}>Enter</kbd> to select
              </span>
              <span style={{ fontSize: 10.5, color: "#94A3B8" }}>
                Press <kbd style={{ background: "#FFFFFF", border: "1px solid #CBD5E1", borderRadius: 4, padding: "1px 4px", fontSize: 9 }}>Esc</kbd> to exit
              </span>
            </div>
          </div>
          <style>{`
            @keyframes scaleUp {
              from { transform: scale(0.97); opacity: 0; }
              to { transform: scale(1); opacity: 1; }
            }
          `}</style>
        </div>
      )}
    </header>
  );
}

