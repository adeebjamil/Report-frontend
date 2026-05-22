"use client";

import { Search, Command, LogOut, Folder, Calendar, Lightbulb, Loader2, ArrowRight, X } from "lucide-react";
import { usePathname, useRouter } from "next/navigation";
import { useAuth } from "../../lib/auth-store";
import { useNotificationStore } from "../../lib/notification-store";
import Avatar from "../ui/Avatar";
import { useState, useEffect, useRef } from "react";
import { projectsApi, promptsApi, meetingsApi, type Project, type Prompt, type Meeting } from "../../lib/api";

const PAGE_TITLES: Record<string, { title: string; subtitle: string }> = {
  "/dashboard":   { title: "Dashboard",        subtitle: "Engineering intelligence overview" },
  "/projects":    { title: "Projects",          subtitle: "Manage your active projects" },
  "/prompts":     { title: "AI Prompt Library", subtitle: "Your reusable prompt memory bank" },
  "/meetings":    { title: "Meeting Logs",      subtitle: "Decisions & action items" },
  "/deployments": { title: "Deployments",       subtitle: "Deployment history & status" },
  "/analytics":   { title: "Analytics",         subtitle: "Engineering insights & trends" },
  "/architecture":{ title: "Architecture",      subtitle: "System design canvas" },
};

// Notification helpers removed to avoid unused-symbol warnings. Will reintroduce when notifications UI is used.

export default function DynamicTopBar() {
  const pathname = usePathname();
  const router = useRouter();
  const { user, logout } = useAuth();
  const [showMenu, setShowMenu] = useState(false);
  const info = PAGE_TITLES[pathname] ?? { title: "DevBrain", subtitle: "" };

  // Notifications State Management
  const { fetchNotifications, initializeSocket, disconnectSocket } = useNotificationStore();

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

  // Notifications UI removed — no outside-click handler required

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

  // Notification toggle removed; keep handler in codebase if needed later.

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
      borderBottom: "1px solid var(--color-border)", background: "var(--color-surface)",
      flexShrink: 0, gap: 16,
      boxShadow: "0 1px 3px rgba(49,46,129,0.06)",
      position: "relative",
    }}>
      {/* Title block */}
      <div style={{ minWidth: 0 }}>
        <h1 style={{ fontSize: 16, fontWeight: 700, color: "var(--color-text-primary)", letterSpacing: "-0.02em", whiteSpace: "nowrap" }}>{info.title}</h1>
        {info.subtitle && <p style={{ fontSize: 11.5, color: "var(--color-text-muted)", marginTop: -1 }}>{info.subtitle}</p>}
      </div>

      {/* Clickable Search Trigger */}
      <div style={{ flex: 1, maxWidth: 400 }}>
        <div 
          onClick={handleOpenSearch}
          style={{
            display: "flex", alignItems: "center", gap: 8,
            background: "var(--color-muted)", border: "1px solid var(--color-border)",
            borderRadius: 8, padding: "7px 12px", cursor: "text",
            transition: "border-color 0.15s ease, box-shadow 0.15s ease",
          }}
          onMouseEnter={(e) => {
            e.currentTarget.style.borderColor = "var(--color-ring)";
            e.currentTarget.style.boxShadow = "0 2px 4px rgba(139,92,246,0.08)";
          }}
          onMouseLeave={(e) => {
            e.currentTarget.style.borderColor = "var(--color-border)";
            e.currentTarget.style.boxShadow = "none";
          }}
        >
          <Search size={13} color="var(--color-text-muted)" />
          <span style={{ fontSize: 13, color: "var(--color-text-muted)", flex: 1, userSelect: "none" }}>Search projects, prompts, meetings...</span>
          <div style={{ display: "flex", alignItems: "center", gap: 2, background: "var(--color-accent)", border: "1px solid var(--color-border)", borderRadius: 4, padding: "1px 6px" }}>
            <Command size={9} color="var(--color-text-muted)" /><span style={{ fontSize: 10, color: "var(--color-text-muted)", fontWeight: 600 }}>K</span>
          </div>
        </div>
      </div>

      {/* Right Side Actions */}
      <div style={{ display: "flex", alignItems: "center", gap: 8, flexShrink: 0 }}>
        
        {/* User Account Menu */}
        <div style={{ position: "relative" }}>
          <button
            onClick={() => setShowMenu((v) => !v)}
            style={{ display: "flex", alignItems: "center", gap: 8, padding: "4px 10px 4px 4px", borderRadius: 10, border: "1px solid var(--color-border)", background: "var(--color-muted)", cursor: "pointer" }}
          >
            <Avatar name={user?.name} role={user?.role} size={28} />
            <span style={{ fontSize: 13, fontWeight: 600, color: "var(--color-text-primary)" }}>{user?.name?.split(" ")[0] ?? "User"}</span>
          </button>

          {showMenu && (
            <>
              <div onClick={() => setShowMenu(false)} style={{ position: "fixed", inset: 0, zIndex: 99 }} />
              <div style={{ position: "absolute", right: 0, top: "calc(100% + 6px)", width: 200, background: "var(--color-surface)", borderRadius: 10, border: "1px solid var(--color-border)", boxShadow: "0 8px 24px rgba(49,46,129,0.12)", zIndex: 100, overflow: "hidden" }}>
                <div style={{ padding: "12px 14px", borderBottom: "1px solid var(--color-muted)" }}>
                  <div style={{ fontWeight: 600, fontSize: 13, color: "var(--color-text-primary)" }}>{user?.name}</div>
                  <div style={{ fontSize: 11.5, color: "var(--color-text-muted)", marginTop: 2 }}>{user?.email}</div>
                </div>
                <button
                  onClick={() => { setShowMenu(false); logout(); }}
                  style={{ width: "100%", padding: "10px 14px", display: "flex", alignItems: "center", gap: 8, background: "none", border: "none", cursor: "pointer", color: "var(--color-destructive)", fontSize: 13, fontWeight: 500 }}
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
          background: "rgba(49, 46, 129, 0.35)",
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
            background: "var(--color-surface)", borderRadius: 16,
            border: "1px solid var(--color-border)",
            boxShadow: "0 25px 50px -12px rgba(49,46,129,0.25)",
            overflow: "hidden", display: "flex", flexDirection: "column",
            maxHeight: 520, animation: "scaleUp 0.15s ease-out"
          }}>
            {/* Input Header */}
            <div style={{ display: "flex", alignItems: "center", gap: 12, padding: "14px 18px", borderBottom: "1px solid var(--color-muted)" }}>
              <Search size={18} color="var(--color-text-muted)" />
              <input
                ref={searchInputRef}
                type="text"
                placeholder="Type to search projects, prompts, or meeting logs..."
                value={searchQuery}
                onChange={(e) => setSearchQuery(e.target.value)}
                style={{
                  flex: 1, border: "none", outline: "none",
                  fontSize: 14.5, color: "var(--color-text-primary)", fontWeight: 500,
                  background: "transparent",
                }}
              />
              <button 
                onClick={() => setIsSearchOpen(false)}
                style={{ background: "var(--color-muted)", border: "none", padding: 4, borderRadius: 6, cursor: "pointer", color: "var(--color-text-muted)" }}
              >
                <X size={14} />
              </button>
            </div>

            {/* Content Results */}
            <div style={{ flex: 1, overflowY: "auto", padding: "14px 18px" }}>
              {loadingSearch ? (
                <div style={{ display: "flex", flexDirection: "column", alignItems: "center", justifyContent: "center", padding: 40, gap: 10, color: "var(--color-text-muted)" }}>
                  <Loader2 size={24} className="animate-spin" style={{ color: "var(--color-primary)" }} />
                  <span style={{ fontSize: 13, fontWeight: 500 }}>Indexing search repository...</span>
                </div>
              ) : !searchQuery ? (
                <div>
                  <h4 style={{ fontSize: 11, fontWeight: 700, color: "var(--color-text-muted)", textTransform: "uppercase", letterSpacing: "0.05em", marginBottom: 12 }}>Suggestions</h4>
                  <div style={{ display: "flex", flexDirection: "column", gap: 6 }}>
                    <div 
                      onClick={() => handleResultClick("/projects")}
                      style={{ display: "flex", alignItems: "center", gap: 10, padding: "8px 12px", borderRadius: 8, cursor: "pointer", background: "var(--color-muted)", color: "var(--color-text-primary)", fontSize: 13, fontWeight: 600 }}
                    >
                      <Folder size={15} color="var(--color-primary)" /> Manage Active Projects
                    </div>
                    <div 
                      onClick={() => handleResultClick("/prompts")}
                      style={{ display: "flex", alignItems: "center", gap: 10, padding: "8px 12px", borderRadius: 8, cursor: "pointer", background: "var(--color-muted)", color: "var(--color-text-primary)", fontSize: 13, fontWeight: 600 }}
                    >
                      <Lightbulb size={15} color="#F97316" /> Reuse Engineering Prompts
                    </div>
                    <div 
                      onClick={() => handleResultClick("/meetings")}
                      style={{ display: "flex", alignItems: "center", gap: 10, padding: "8px 12px", borderRadius: 8, cursor: "pointer", background: "var(--color-muted)", color: "var(--color-text-primary)", fontSize: 13, fontWeight: 600 }}
                    >
                      <Calendar size={15} color="#10B981" /> Search Meeting Actions & Decisions
                    </div>
                  </div>
                </div>
              ) : !hasAnyResults ? (
                <div style={{ padding: "40px 20px", textAlign: "center", color: "var(--color-text-muted)" }}>
                  <Search size={28} style={{ margin: "0 auto 12px", strokeWidth: 1.5, opacity: 0.6 }} />
                  <p style={{ fontSize: 13.5, fontWeight: 600 }}>No results found for &quot;{searchQuery}&quot;</p>
                  <p style={{ fontSize: 11.5, color: "var(--color-text-muted)", marginTop: 4 }}>Try checking spelling or type another keyword.</p>
                </div>
              ) : (
                <div style={{ display: "flex", flexDirection: "column", gap: 18 }}>
                  
                  {/* PROJECTS MATCHES */}
                  {filteredProjects.length > 0 && (
                    <div>
                      <h4 style={{ fontSize: 11, fontWeight: 700, color: "var(--color-primary)", textTransform: "uppercase", letterSpacing: "0.05em", marginBottom: 8, display: "flex", alignItems: "center", gap: 6 }}>
                        📁 Projects ({filteredProjects.length})
                      </h4>
                      <div style={{ display: "flex", flexDirection: "column", gap: 6 }}>
                        {filteredProjects.map((p) => (
                          <div
                            key={p.id}
                            onClick={() => handleResultClick(`/projects`)}
                            style={{
                              padding: "10px 12px", borderRadius: 8, border: "1px solid var(--color-muted)",
                              cursor: "pointer", display: "flex", justifyContent: "space-between", alignItems: "center",
                              transition: "all 0.15s ease",
                            }}
                            onMouseEnter={(e) => {
                              e.currentTarget.style.borderColor = "var(--color-border)";
                              e.currentTarget.style.background = "var(--color-muted)";
                            }}
                            onMouseLeave={(e) => {
                              e.currentTarget.style.borderColor = "var(--color-muted)";
                              e.currentTarget.style.background = "transparent";
                            }}
                          >
                            <div>
                              <span style={{ fontSize: 13, fontWeight: 700, color: "var(--color-text-primary)" }}>{p.name}</span>
                              <p style={{ fontSize: 11.5, color: "var(--color-text-muted)", marginTop: 2 }}>{p.description || "No description provided."}</p>
                            </div>
                            <ArrowRight size={13} color="var(--color-text-muted)" />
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
                              padding: "10px 12px", borderRadius: 8, border: "1px solid var(--color-muted)",
                              cursor: "pointer", display: "flex", justifyContent: "space-between", alignItems: "center",
                              transition: "all 0.15s ease",
                            }}
                            onMouseEnter={(e) => {
                              e.currentTarget.style.borderColor = "var(--color-border)";
                              e.currentTarget.style.background = "var(--color-muted)";
                            }}
                            onMouseLeave={(e) => {
                              e.currentTarget.style.borderColor = "var(--color-muted)";
                              e.currentTarget.style.background = "transparent";
                            }}
                          >
                            <div>
                              <span style={{ fontSize: 13, fontWeight: 700, color: "var(--color-text-primary)" }}>{pr.title}</span>
                              <p style={{ fontSize: 11.5, color: "var(--color-text-muted)", marginTop: 2, whiteSpace: "nowrap", overflow: "hidden", textOverflow: "ellipsis", maxWidth: 450 }}>
                                {pr.content}
                              </p>
                            </div>
                            <ArrowRight size={13} color="var(--color-text-muted)" />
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
                              padding: "10px 12px", borderRadius: 8, border: "1px solid var(--color-muted)",
                              cursor: "pointer", display: "flex", justifyContent: "space-between", alignItems: "center",
                              transition: "all 0.15s ease",
                            }}
                            onMouseEnter={(e) => {
                              e.currentTarget.style.borderColor = "var(--color-border)";
                              e.currentTarget.style.background = "var(--color-muted)";
                            }}
                            onMouseLeave={(e) => {
                              e.currentTarget.style.borderColor = "var(--color-muted)";
                              e.currentTarget.style.background = "transparent";
                            }}
                          >
                            <div>
                              <span style={{ fontSize: 13, fontWeight: 700, color: "var(--color-text-primary)" }}>{m.title}</span>
                              <p style={{ fontSize: 11.5, color: "var(--color-text-muted)", marginTop: 2 }}>Type: {m.type} • Date: {new Date(m.date).toLocaleDateString()}</p>
                            </div>
                            <ArrowRight size={13} color="var(--color-text-muted)" />
                          </div>
                        ))}
                      </div>
                    </div>
                  )}

                </div>
              )}
            </div>

            {/* Search Footer info */}
            <div style={{ padding: "10px 18px", borderTop: "1px solid var(--color-muted)", background: "var(--color-muted)", display: "flex", justifyContent: "space-between", alignItems: "center" }}>
              <span style={{ fontSize: 10.5, color: "var(--color-text-muted)" }}>
                Use <kbd style={{ background: "var(--color-surface)", border: "1px solid var(--color-border)", borderRadius: 4, padding: "1px 4px", fontSize: 9 }}>↑↓</kbd> to navigate, <kbd style={{ background: "var(--color-surface)", border: "1px solid var(--color-border)", borderRadius: 4, padding: "1px 4px", fontSize: 9 }}>Enter</kbd> to select
              </span>
              <span style={{ fontSize: 10.5, color: "var(--color-text-muted)" }}>
                Press <kbd style={{ background: "var(--color-surface)", border: "1px solid var(--color-border)", borderRadius: 4, padding: "1px 4px", fontSize: 9 }}>Esc</kbd> to exit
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

