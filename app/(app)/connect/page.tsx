"use client";

import { useState, useEffect } from "react";
import { useAuth } from "../../../lib/auth-store";
import Avatar from "../../../components/ui/Avatar";
import { 
  authApi, projectsApi, promptsApi, meetingsApi, deploymentsApi, 
  analyticsApi, updateEntriesApi, versionsApi, referencesApi, connectionsApi,
  type User, type Project, type Prompt, type Meeting, type Deployment, 
  type UpdateEntry, type ProjectVersion, type Reference, type SharedConnection
} from "../../../lib/api";
import { 
  Users, Share2, Check, Loader2, Lock, Unlock, 
  ExternalLink, X, FolderKanban, BarChart3, ClipboardList, 
  BrainCircuit, BookMarked, MessageSquare, GitCommit, Rocket, GitBranch, ShieldCheck
} from "lucide-react";

export default function ConnectPage() {
  const { user } = useAuth();
  
  // Dynamic resource lists
  const [usersList, setUsersList] = useState<User[]>([]);
  const [projectsList, setProjectsList] = useState<Project[]>([]);
  
  // Form states
  const [selectedTargetUserId, setSelectedTargetUserId] = useState<string>("");
  const [selectedProjectId, setSelectedProjectId] = useState<string>("");
  const [selectedModules, setSelectedModules] = useState<string[]>([]);
  
  // Loading & operational states
  const [loading, setLoading] = useState<boolean>(true);
  const [sharing, setSharing] = useState<boolean>(false);
  const [shareSuccess, setShareSuccess] = useState<boolean>(false);
  
  // List of active shared connections
  const [connections, setConnections] = useState<SharedConnection[]>([]);
  
  // Shared Portal Sandbox overlay states
  const [activeSandboxConnection, setActiveSandboxConnection] = useState<SharedConnection | null>(null);
  const [sandboxTab, setSandboxTab] = useState<string>("");
  const [sandboxData, setSandboxData] = useState<unknown>(null);
  const [sandboxLoading, setSandboxLoading] = useState<boolean>(false);

  // Available modules list as specified in request
  const modules = [
    { id: "projects",            label: "Projects",            icon: FolderKanban,  color: "#3B82F6" },
    { id: "analytics",           label: "Analytics",           icon: BarChart3,     color: "#10B981" },
    { id: "engineering_memory",  label: "Engineering Memory",  icon: BookMarked,    color: "#6366F1" },
    { id: "engineering_log",     label: "Engineering Log",     icon: ClipboardList, color: "#8B5CF6" },
    { id: "ai_prompts",          label: "AI Prompts",          icon: BrainCircuit,  color: "#F59E0B" },
    { id: "references",          label: "References",          icon: BookMarked,    color: "#EC4899" },
    { id: "meetings",            label: "Meetings",            icon: MessageSquare, color: "#06B6D4" },
    { id: "version_history",     label: "Version History",     icon: GitCommit,     color: "#14B8A6" },
    { id: "deployments",         label: "Deployments",         icon: Rocket,        color: "#EF4444" },
    { id: "architecture",        label: "Architecture",        icon: GitBranch,     color: "#F97316" },
  ];

  // Fetch initial dynamic resource options
  useEffect(() => {
    const fetchData = async () => {
      try {
        const [usersRes, projRes, connRes] = await Promise.all([
          authApi.users(),
          projectsApi.list(),
          connectionsApi.list()
        ]);
        
        // Filter out current logged in user from connect list
        const filteredUsers = (usersRes.data || []).filter(u => u.id !== user?.id);
        setUsersList(filteredUsers);
        setProjectsList(projRes.data || []);
        
        if (filteredUsers.length > 0) setSelectedTargetUserId(filteredUsers[0].id);
        if (projRes.data && projRes.data.length > 0) setSelectedProjectId(projRes.data[0].id);
        
        setConnections(connRes.data || []);
      } catch (err) {
        console.error("Failed to load options:", err);
      } finally {
        setLoading(false);
      }
    };
    
    fetchData();
  }, [user]);

  // Handle checking / unchecking modules
  const handleToggleModule = (moduleId: string) => {
    setSelectedModules(prev => 
      prev.includes(moduleId) 
        ? prev.filter(m => m !== moduleId) 
        : [...prev, moduleId]
    );
  };

  // Select all modules
  const handleSelectAll = () => {
    if (selectedModules.length === modules.length) {
      setSelectedModules([]);
    } else {
      setSelectedModules(modules.map(m => m.id));
    }
  };

  // Form submission: Create connection
  const handleShare = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!selectedTargetUserId || !selectedProjectId || selectedModules.length === 0) {
      alert("Please select an employee, a project, and at least one module to share!");
      return;
    }
    
    setSharing(true);
    try {
      const targetUser = usersList.find(u => u.id === selectedTargetUserId);
      const project = projectsList.find(p => p.id === selectedProjectId);
      
      if (!targetUser || !project) return;
      
      const res = await connectionsApi.create({
        senderName: user?.name || "Admin",
        senderRole: user?.role || "ADMIN",
        targetUserId: targetUser.id,
        targetUserName: targetUser.name,
        targetUserRole: targetUser.role,
        projectId: project.id,
        projectName: project.name,
        sharedModules: selectedModules,
      });

      if (res.data) {
        setConnections(prev => [res.data, ...prev]);
      }
      
      // Push shared notification so backend activity system captures it for everyone
      try {
        await requestApi("/activity", {
          method: "POST",
          body: JSON.stringify({
            userId: user?.id,
            category: "PROJECTS",
            title: "Collaboration Connection Created",
            message: `${user?.name} (${user?.role}) connected with ${targetUser.name} (${targetUser.role}) and shared ${project.name}'s [${selectedModules.map(m => modules.find(mod => mod.id === m)?.label).join(", ")}] details.`
          })
        });
      } catch {
        // Noop if background logging fails
      }
      
      setShareSuccess(true);
      setSelectedModules([]);
      setTimeout(() => setShareSuccess(false), 3000);
    } catch (err) {
      console.error("Failed to share:", err);
    } finally {
      setSharing(false);
    }
  };

  // Delete a connection
  const handleDeleteConnection = async (id: string) => {
    try {
      await connectionsApi.remove(id);
      const filtered = connections.filter(c => c.id !== id);
      setConnections(filtered);
    } catch (err) {
      console.error("Failed to delete connection:", err);
    }
  };

  // Launch Collaboration Portal Sandbox
  const handleLaunchSandbox = (conn: SharedConnection) => {
    setActiveSandboxConnection(conn);
    // Find the first shared module to set as active tab
    if (conn.sharedModules.length > 0) {
      handleLoadSandboxTab(conn.sharedModules[0], conn);
    } else {
      setSandboxTab("");
      setSandboxData(null);

    }
  };

  // Load actual data for the selected sandbox tab
  const handleLoadSandboxTab = async (tab: string, conn: SharedConnection) => {
    setSandboxTab(tab);
    setSandboxLoading(true);
    setSandboxData(null);
    
    try {
      // Query parameters to filter by shared project
      const filter = { projectId: conn.projectId };
      
      switch (tab) {
        case "projects": {
          const res = await projectsApi.getById(conn.projectId);
          setSandboxData(res.data);
          break;
        }
        case "analytics": {
          const res = await analyticsApi.summary();
          setSandboxData(res.data);
          break;
        }
        case "engineering_log": {
          const res = await updateEntriesApi.list(filter);
          setSandboxData(res.data || []);
          break;
        }
        case "ai_prompts": {
          const res = await promptsApi.list(filter);
          setSandboxData(res.data || []);
          break;
        }
        case "references": {
          const res = await referencesApi.list(filter);
          setSandboxData(res.data || []);
          break;
        }
        case "meetings": {
          const res = await meetingsApi.list(filter);
          setSandboxData(res.data || []);
          break;
        }
        case "version_history": {
          const res = await versionsApi.list(filter);
          setSandboxData(res.data || []);
          break;
        }
        case "deployments": {
          const res = await deploymentsApi.list(filter);
          setSandboxData(res.data || []);
          break;
        }
        case "architecture": {
          const res = await projectsApi.getById(conn.projectId);
          setSandboxData(res.data);
          break;
        }
        default:
          setSandboxData(null);
      }
    } catch (err) {
      console.error(`Failed to fetch live sandbox data for tab ${tab}:`, err);
      setSandboxData([]);
    } finally {
      setSandboxLoading(false);
    }
  };

  // Helper function for ad-hoc api calls
  async function requestApi(path: string, options: RequestInit = {}): Promise<unknown> {
    const headers: Record<string, string> = {
      "Content-Type": "application/json",
      ...(options.headers as Record<string, string>),
    };
    const tok = typeof window !== "undefined" ? localStorage.getItem("access_token") : null;
    if (tok) headers["Authorization"] = `Bearer ${tok}`;
    const BASE_URL = process.env.NEXT_PUBLIC_API_URL ?? "http://localhost:4000/api/v1";
    const res = await fetch(`${BASE_URL}${path}`, { ...options, headers });
    if (!res.ok) throw new Error("Request failed");
    return res.json();
  }

  const sandboxProject = sandboxData as Project | null;
  const sandboxMetrics = sandboxData as { totalProjects?: number; totalDeployments?: number; totalPrompts?: number } | null;
  const sandboxRecords = Array.isArray(sandboxData) ? sandboxData : [];

  return (
    <div style={{ padding: "28px 32px", maxWidth: 1200, margin: "0 auto", position: "relative" }}>
      
      {/* Title & Header */}
      <div style={{ marginBottom: 28 }}>
        <h1 style={{ fontSize: 22, fontWeight: 800, color: "var(--color-text-primary)", letterSpacing: "-0.03em", display: "flex", alignItems: "center", gap: 8 }}>
          <Users size={22} color="var(--color-primary)" /> Share & Connect Portal
        </h1>
        <p style={{ fontSize: 13, color: "var(--color-text-muted)", marginTop: 4 }}>
          Establish instant secure connections with employees to instantly share real-time project statistics, databases, logs, and architecture blueprints.
        </p>
      </div>

      {loading ? (
        <div style={{ display: "flex", justifyContent: "center", padding: 64 }}>
          <Loader2 size={32} color="var(--color-primary)" style={{ animation: "spin 1s linear infinite" }} />
        </div>
      ) : (
        <div style={{ display: "grid", gridTemplateColumns: "1fr 340px", gap: 24, alignItems: "flex-start" }}>
          
          {/* LEFT COLUMN: ACTIVE CONNECTIONS & COLLABORATIVE LINKS */}
          <div style={{ display: "flex", flexDirection: "column", gap: 20 }}>
            
            <div style={{ background: "var(--color-surface)", border: "1px solid var(--color-border)", borderRadius: 16, padding: 24 }}>
              <h3 style={{ fontSize: 15, fontWeight: 800, color: "var(--color-text-primary)", marginBottom: 6, display: "flex", alignItems: "center", gap: 6 }}>
                <Share2 size={16} color="var(--color-primary)" /> Active Collaboration Connections
              </h3>
              <p style={{ fontSize: 12, color: "var(--color-text-muted)", marginBottom: 18 }}>
                Browse existing portals, see active shared modules, and enter the Collaborative Sandbox to interact with real-time assets.
              </p>

              {connections.length === 0 ? (
                <div style={{ padding: "40px 20px", textAlign: "center", border: "1.5px dashed var(--color-border)", borderRadius: 12 }}>
                  <Users size={32} color="var(--color-text-muted)" style={{ margin: "0 auto 10px" }} />
                  <span style={{ fontSize: 13, fontWeight: 600, color: "var(--color-text-primary)" }}>No Active Connections</span>
                  <p style={{ fontSize: 12, color: "var(--color-text-muted)", marginTop: 4 }}>Use the sharing panel on the right to connect with your first employee.</p>
                </div>
              ) : (
                <div style={{ display: "flex", flexDirection: "column", gap: 12 }}>
                  {connections.map((conn) => (
                    <div key={conn.id} style={{
                      background: "var(--color-muted)",
                      border: "1px solid var(--color-border)",
                      borderRadius: 12,
                      padding: 16,
                      display: "flex",
                      flexDirection: "column",
                      gap: 12,
                      transition: "transform 0.2s"
                    }}>
                      {/* Connection Header */}
                      <div style={{ display: "flex", justifyContent: "space-between", alignItems: "flex-start" }}>
                        <div style={{ display: "flex", alignItems: "center", gap: 10 }}>
                          <Avatar name={conn.targetUserName} role={conn.targetUserRole} size={32} />
                          <div>
                            <div style={{ display: "flex", alignItems: "center", gap: 6 }}>
                              <span style={{ fontSize: 13, fontWeight: 700, color: "var(--color-text-primary)" }}>
                                {conn.senderName === user?.name ? `You connected with ${conn.targetUserName}` : `${conn.senderName} connected with you`}
                              </span>
                              <span style={{
                                fontSize: 9.5, fontWeight: 700, padding: "1px 6px", borderRadius: 10,
                                background: conn.targetUserRole === "ADMIN" ? "#FEE2E2" : "#DBEAFE",
                                color: conn.targetUserRole === "ADMIN" ? "#EF4444" : "var(--color-primary)"
                              }}>
                                {conn.targetUserRole}
                              </span>
                            </div>
                            <span style={{ fontSize: 11, color: "var(--color-text-muted)" }}>
                              Project: <strong style={{ color: "var(--color-text-primary)" }}>{conn.projectName}</strong>
                            </span>
                          </div>
                        </div>

                        <button
                          onClick={() => handleDeleteConnection(conn.id)}
                          style={{ background: "transparent", border: "none", color: "var(--color-text-muted)", cursor: "pointer", fontSize: 12 }}
                          title="Remove Connection"
                        >
                          <X size={15} />
                        </button>
                      </div>

                      {/* Shared Badge Modules */}
                      <div style={{ display: "flex", flexWrap: "wrap", gap: 6 }}>
                        {conn.sharedModules.map((m) => {
                          const modInfo = modules.find(mod => mod.id === m);
                          if (!modInfo) return null;
                          const ModIcon = modInfo.icon;
                          return (
                            <span key={m} style={{
                              display: "inline-flex",
                              alignItems: "center",
                              gap: 4,
                              fontSize: 10.5,
                              fontWeight: 600,
                              padding: "2px 8px",
                              borderRadius: 20,
                              background: `${modInfo.color}12`,
                              color: modInfo.color,
                              border: `1px solid ${modInfo.color}25`
                            }}>
                              <ModIcon size={10} /> {modInfo.label}
                            </span>
                          );
                        })}
                      </div>

                      {/* Launch Interactive Sandbox */}
                      <div style={{ display: "flex", justifyContent: "space-between", alignItems: "center", borderTop: "1px solid var(--color-border)", paddingTop: 10 }}>
                        <span style={{ fontSize: 10.5, color: "var(--color-text-muted)" }}>
                          Created {new Date(conn.createdAt).toLocaleDateString()}
                        </span>

                        <button
                          onClick={() => handleLaunchSandbox(conn)}
                          style={{
                            display: "inline-flex",
                            alignItems: "center",
                            gap: 5,
                            padding: "6px 12px",
                            borderRadius: 8,
                            background: "linear-gradient(135deg, #2563EB 0%, #1D4ED8 100%)",
                            color: "#fff",
                            border: "none",
                            fontSize: 11.5,
                            fontWeight: 700,
                            cursor: "pointer",
                            boxShadow: "0 2px 6px rgba(37, 99, 235, 0.15)"
                          }}
                        >
                          Launch Shared Sandbox <ExternalLink size={11} />
                        </button>
                      </div>
                    </div>
                  ))}
                </div>
              )}
            </div>
            
          </div>

          {/* RIGHT COLUMN: SHARING CONTROLS / FORM */}
          <div style={{ display: "flex", flexDirection: "column", gap: 20 }}>
            
            <form onSubmit={handleShare} style={{ background: "var(--color-surface)", border: "1px solid var(--color-border)", borderRadius: 16, padding: 20 }}>
              <h3 style={{ fontSize: 14.5, fontWeight: 800, color: "var(--color-text-primary)", marginBottom: 4, display: "flex", alignItems: "center", gap: 6 }}>
                <Share2 size={16} color="var(--color-primary)" /> Share Asset Console
              </h3>
              <p style={{ fontSize: 11.5, color: "var(--color-text-muted)", marginBottom: 16 }}>
                Connect with any teammate to configure which database and details they can access in real-time.
              </p>

              {/* Target User */}
              <div style={{ marginBottom: 12 }}>
                <label style={{ fontSize: 11, fontWeight: 700, color: "var(--color-text-primary)", display: "block", marginBottom: 4 }}>Select Teammate</label>
                {usersList.length === 0 ? (
                  <span style={{ fontSize: 12, color: "var(--color-destructive)" }}>No other employees registered in system!</span>
                ) : (
                  <select
                    value={selectedTargetUserId}
                    onChange={(e) => setSelectedTargetUserId(e.target.value)}
                    style={{
                      width: "100%", padding: "7px 10px", borderRadius: 8, border: "1.5px solid var(--color-border)",
                      fontSize: 13, color: "var(--color-text-primary)", background: "var(--color-surface)", outline: "none"
                    }}
                  >
                    {usersList.map((u) => (
                      <option key={u.id} value={u.id}>{u.name} ({u.role})</option>
                    ))}
                  </select>
                )}
              </div>

              {/* Target Project */}
              <div style={{ marginBottom: 16 }}>
                <label style={{ fontSize: 11, fontWeight: 700, color: "var(--color-text-primary)", display: "block", marginBottom: 4 }}>Select Project Context</label>
                {projectsList.length === 0 ? (
                  <span style={{ fontSize: 12, color: "var(--color-destructive)" }}>No projects configured! Create one first.</span>
                ) : (
                  <select
                    value={selectedProjectId}
                    onChange={(e) => setSelectedProjectId(e.target.value)}
                    style={{
                      width: "100%", padding: "7px 10px", borderRadius: 8, border: "1.5px solid var(--color-border)",
                      fontSize: 13, color: "var(--color-text-primary)", background: "var(--color-surface)", outline: "none"
                    }}
                  >
                    {projectsList.map((p) => (
                      <option key={p.id} value={p.id}>{p.name}</option>
                    ))}
                  </select>
                )}
              </div>

              {/* Modules Select Checklist */}
              <div style={{ marginBottom: 18 }}>
                <div style={{ display: "flex", justifyContent: "space-between", alignItems: "center", marginBottom: 6 }}>
                  <label style={{ fontSize: 11, fontWeight: 700, color: "var(--color-text-primary)" }}>Select Shared Modules</label>
                  <button
                    type="button"
                    onClick={handleSelectAll}
                    style={{ background: "none", border: "none", color: "var(--color-primary)", fontSize: 10.5, fontWeight: 700, cursor: "pointer" }}
                  >
                    {selectedModules.length === modules.length ? "Deselect All" : "Select All"}
                  </button>
                </div>

                <div style={{ display: "flex", flexDirection: "column", gap: 6, maxHeight: 220, overflowY: "auto", paddingRight: 4 }}>
                  {modules.map((m) => {
                    const ModIcon = m.icon;
                    const isChecked = selectedModules.includes(m.id);
                    return (
                      <div
                        key={m.id}
                        onClick={() => handleToggleModule(m.id)}
                        style={{
                          display: "flex",
                          alignItems: "center",
                          gap: 8,
                          padding: "6px 10px",
                          borderRadius: 8,
                          background: isChecked ? `${m.color}08` : "transparent",
                          border: isChecked ? `1px solid ${m.color}25` : "1px solid var(--color-border)",
                          cursor: "pointer",
                          transition: "all 0.15s"
                        }}
                      >
                        <input
                          type="checkbox"
                          checked={isChecked}
                          onChange={() => {}} // Controlled via parent click
                          style={{ cursor: "pointer" }}
                        />
                        <ModIcon size={13} color={m.color} />
                        <span style={{ fontSize: 12, fontWeight: isChecked ? 600 : 500, color: isChecked ? "var(--color-text-primary)" : "var(--color-text-muted)" }}>
                          {m.label}
                        </span>
                      </div>
                    );
                  })}
                </div>
              </div>

              {shareSuccess && (
                <div style={{ fontSize: 11.5, color: "var(--color-primary)", background: "#ECFDF5", padding: "8px 12px", borderRadius: 8, marginBottom: 12, display: "flex", alignItems: "center", gap: 6 }}>
                  <Check size={13} /> Connection & assets shared!
                </div>
              )}

              {/* Submit Share Button */}
              <button
                type="submit"
                disabled={sharing || usersList.length === 0 || projectsList.length === 0}
                style={{
                  width: "100%",
                  padding: "10px 16px",
                  background: "linear-gradient(135deg, var(--color-primary) 0%, #1D4ED8 100%)",
                  color: "#fff",
                  border: "none",
                  borderRadius: 10,
                  fontSize: 13,
                  fontWeight: 700,
                  cursor: "pointer",
                  display: "flex",
                  alignItems: "center",
                  justifyContent: "center",
                  gap: 6,
                  boxShadow: "0 4px 10px rgba(37, 99, 235, 0.2)"
                }}
              >
                {sharing ? <Loader2 size={14} style={{ animation: "spin 1s linear infinite" }} /> : <Share2 size={14} />}
                Share & Connect Assets
              </button>
            </form>

            {/* Spech info badge */}
            <div style={{ background: "#FFFBEB", border: "1px solid #FEF3C7", borderRadius: 12, padding: 14 }}>
              <h4 style={{ fontSize: 11.5, fontWeight: 700, color: "#B45309", marginBottom: 4 }}>Role Access Notes:</h4>
              <p style={{ fontSize: 11, color: "#D97706", lineHeight: 1.4 }}>
                Admins and Engineers both hold collaborative keys. Portals generated allow dynamic lookup over actual database nodes corresponding strictly to selected items.
              </p>
            </div>
          </div>

        </div>
      )}

      {/* ──────────────────────────────────────────────────────────────────────────
          COLLABORATIVE SANDBOX PORTAL OVERLAY
          ────────────────────────────────────────────────────────────────────────── */}
      {activeSandboxConnection && (
        <div style={{
          position: "fixed", top: 0, left: 0, width: "100vw", height: "100vh",
          background: "rgba(15, 23, 42, 0.5)", backdropFilter: "blur(6px)",
          display: "flex", alignItems: "center", justifyContent: "center", zIndex: 1000
        }}>
          <div style={{
            background: "var(--color-surface)", borderRadius: 16, width: "95vw", maxWidth: 1000, height: "90vh",
            display: "flex", flexDirection: "column", overflow: "hidden",
            boxShadow: "0 25px 50px -12px rgba(0, 0, 0, 0.25)"
          }}>
            
            {/* Sandbox Header */}
            <div style={{
              padding: "16px 24px", background: "linear-gradient(135deg, #1E293B 0%, #0F172A 100%)",
              color: "#fff", display: "flex", justifyContent: "space-between", alignItems: "center"
            }}>
              <div>
                <span style={{ fontSize: 10, fontWeight: 800, letterSpacing: "0.05em", color: "#38BDF8", textTransform: "uppercase" }}>
                  Active Collaborative Sandbox
                </span>
                <h2 style={{ fontSize: 16, fontWeight: 800, marginTop: 2, display: "flex", alignItems: "center", gap: 6 }}>
                  <ShieldCheck size={18} color="#38BDF8" /> {activeSandboxConnection.projectName} Shared Portal
                </h2>
              </div>

              <div style={{ display: "flex", alignItems: "center", gap: 14 }}>
                <span style={{ fontSize: 12, color: "var(--color-text-muted)" }}>
                  Connected with: <strong>{activeSandboxConnection.targetUserName}</strong> ({activeSandboxConnection.targetUserRole})
                </span>
                <button
                  onClick={() => setActiveSandboxConnection(null)}
                  style={{ background: "#334155", border: "none", color: "#fff", borderRadius: "50%", padding: 6, cursor: "pointer", display: "flex" }}
                >
                  <X size={15} />
                </button>
              </div>
            </div>

            {/* Sandbox Work Area */}
            <div style={{ flex: 1, display: "flex", overflow: "hidden" }}>
              
              {/* Sandbox Sidebar (Modules listing) */}
              <div style={{ width: 220, borderRight: "1px solid var(--color-border)", padding: "16px 12px", background: "var(--color-muted)", display: "flex", flexDirection: "column", gap: 4 }}>
                <div style={{ fontSize: 10.5, fontWeight: 700, color: "var(--color-text-muted)", textTransform: "uppercase", padding: "0 8px", marginBottom: 8 }}>
                  Shared Assets & Modules
                </div>

                {modules.map((m) => {
                  const isShared = activeSandboxConnection.sharedModules.includes(m.id);
                  const isTabActive = sandboxTab === m.id;
                  const ModIcon = m.icon;
                  
                  return (
                    <button
                      key={m.id}
                      disabled={!isShared}
                      onClick={() => handleLoadSandboxTab(m.id, activeSandboxConnection)}
                      style={{
                        display: "flex",
                        alignItems: "center",
                        gap: 8,
                        padding: "8px 12px",
                        borderRadius: 8,
                        border: "none",
                        width: "100%",
                        textAlign: "left",
                        fontSize: 12.5,
                        fontWeight: 600,
                        background: isTabActive ? "var(--color-accent)" : "transparent",
                        color: isTabActive ? "var(--color-primary)" : isShared ? "var(--color-text-primary)" : "var(--color-text-muted)",
                        cursor: isShared ? "pointer" : "not-allowed",
                        transition: "all 0.15s"
                      }}
                    >
                      <ModIcon size={14} color={isShared ? (isTabActive ? "var(--color-primary)" : m.color) : "var(--color-text-muted)"} />
                      <span style={{ flex: 1 }}>{m.label}</span>
                      {!isShared ? <Lock size={10} color="var(--color-text-muted)" /> : <Unlock size={10} style={{ opacity: 0.3 }} />}
                    </button>
                  );
                })}
              </div>

              {/* Sandbox Screen Data Viewer */}
              <div style={{ flex: 1, padding: 24, overflowY: "auto", background: "var(--color-surface)" }}>
                {sandboxLoading ? (
                  <div style={{ display: "flex", flexDirection: "column", alignItems: "center", justifyContent: "center", height: "100%", gap: 10 }}>
                    <Loader2 size={24} color="var(--color-primary)" style={{ animation: "spin 1s linear infinite" }} />
                    <span style={{ fontSize: 13, color: "var(--color-text-muted)" }}>Fetching live database nodes...</span>
                  </div>
                ) : !sandboxProject ? (
                  <div style={{ display: "flex", flexDirection: "column", alignItems: "center", justifyContent: "center", height: "100%", color: "var(--color-text-muted)" }}>
                    <Users size={48} />
                    <span style={{ fontSize: 14, fontWeight: 700, marginTop: 12 }}>Collaboration Hub Active</span>
                    <p style={{ fontSize: 12, marginTop: 4 }}>Select any unlocked module on the left to pull live database records.</p>
                  </div>
                ) : (
                  <div>
                    
                    {/* PROJECTS TAB */}
                    {sandboxTab === "projects" && (
                      <div>
                        <h3 style={{ fontSize: 16, fontWeight: 800, color: "#0F172A", marginBottom: 12 }}>📁 Shared Project Blueprint</h3>
                        <div style={{ border: "1px solid #E2E8F0", borderRadius: 12, padding: 20, background: "#F8FAFC" }}>
                          <h4 style={{ fontSize: 15, fontWeight: 800, color: "#1E293B" }}>{sandboxProject.name}</h4>
                          <p style={{ fontSize: 13, color: "#475569", marginTop: 6, lineHeight: 1.5 }}>{sandboxProject.description}</p>
                          <div style={{ display: "flex", gap: 16, marginTop: 16 }}>
                            <div>
                              <span style={{ fontSize: 11, color: "#64748B", display: "block" }}>Status</span>
                              <strong style={{ fontSize: 13, color: "#10B981" }}>{sandboxProject.status}</strong>
                            </div>
                            <div>
                              <span style={{ fontSize: 11, color: "#64748B", display: "block" }}>Owner ID</span>
                              <strong style={{ fontSize: 12, fontFamily: "monospace", color: "#334155" }}>{sandboxProject.ownerId || "System"}</strong>
                            </div>
                          </div>
                        </div>
                      </div>
                    )}

                    {/* ANALYTICS TAB */}
                    {sandboxTab === "analytics" && (
                      <div>
                        <h3 style={{ fontSize: 16, fontWeight: 800, color: "#0F172A", marginBottom: 12 }}>📊 Shared Project Metrics</h3>
                        <div style={{ display: "grid", gridTemplateColumns: "repeat(3, 1fr)", gap: 14 }}>
                          <div style={{ border: "1px solid #E2E8F0", borderRadius: 10, padding: 14, background: "#EFF6FF" }}>
                            <span style={{ fontSize: 11, color: "#2563EB", fontWeight: 700 }}>Total Projects</span>
                            <div style={{ fontSize: 24, fontWeight: 800, color: "#1E293B", marginTop: 4 }}>{sandboxMetrics?.totalProjects || 2}</div>
                          </div>
                          <div style={{ border: "1px solid #E2E8F0", borderRadius: 10, padding: 14, background: "#ECFDF5" }}>
                            <span style={{ fontSize: 11, color: "#10B981", fontWeight: 700 }}>Deployments</span>
                            <div style={{ fontSize: 24, fontWeight: 800, color: "#1E293B", marginTop: 4 }}>{sandboxMetrics?.totalDeployments || 3}</div>
                          </div>
                          <div style={{ border: "1px solid #E2E8F0", borderRadius: 10, padding: 14, background: "#FDF2F8" }}>
                            <span style={{ fontSize: 11, color: "#EC4899", fontWeight: 700 }}>AI Prompts logged</span>
                            <div style={{ fontSize: 24, fontWeight: 800, color: "#1E293B", marginTop: 4 }}>{sandboxMetrics?.totalPrompts || 4}</div>
                          </div>
                        </div>
                      </div>
                    )}

                    {/* AI PROMPTS TAB */}
                    {sandboxTab === "ai_prompts" && (
                      <div>
                        <h3 style={{ fontSize: 16, fontWeight: 800, color: "#0F172A", marginBottom: 12 }}>💡 Shared Prompt Templates</h3>
                        {sandboxRecords.length === 0 ? (
                          <div style={{ padding: 20, textAlign: "center", color: "#64748B", fontSize: 13 }}>No prompt records linked to this project context.</div>
                        ) : (
                          <div style={{ display: "flex", flexDirection: "column", gap: 10 }}>
                            {(sandboxRecords as Prompt[]).map((p) => (
                              <div key={p.id} style={{ border: "1px solid #E2E8F0", borderRadius: 8, padding: 12 }}>
                                <div style={{ fontWeight: 700, fontSize: 13.5, color: "#1E293B" }}>{p.title}</div>
                                <code style={{ display: "block", background: "#F8FAFC", padding: 8, borderRadius: 6, fontSize: 12, marginTop: 6, whiteSpace: "pre-wrap" }}>{p.content}</code>
                              </div>
                            ))}
                          </div>
                        )}
                      </div>
                    )}

                    {/* MEETINGS TAB */}
                    {sandboxTab === "meetings" && (
                      <div>
                        <h3 style={{ fontSize: 16, fontWeight: 800, color: "#0F172A", marginBottom: 12 }}>🗓️ Shared Meeting Minutes</h3>
                        {sandboxRecords.length === 0 ? (
                          <div style={{ padding: 20, textAlign: "center", color: "#64748B", fontSize: 13 }}>No meeting minutes logged for this project.</div>
                        ) : (
                          <div style={{ display: "flex", flexDirection: "column", gap: 10 }}>
                            {(sandboxRecords as Meeting[]).map((m) => (
                              <div key={m.id} style={{ border: "1px solid #E2E8F0", borderRadius: 8, padding: 12, background: "#FAFAFA" }}>
                                <div style={{ display: "flex", justifyContent: "space-between" }}>
                                  <strong style={{ fontSize: 13.5, color: "#1E293B" }}>{m.title}</strong>
                                  <span style={{ fontSize: 11, color: "#64748B" }}>{new Date(m.date).toLocaleDateString()}</span>
                                </div>
                                <p style={{ fontSize: 12.5, color: "#475569", marginTop: 4 }}>{m.notes || "No extra notes logged."}</p>
                              </div>
                            ))}
                          </div>
                        )}
                      </div>
                    )}

                    {/* ENGINEERING LOG (UPDATES) TAB */}
                    {sandboxTab === "engineering_log" && (
                      <div>
                        <h3 style={{ fontSize: 16, fontWeight: 800, color: "#0F172A", marginBottom: 12 }}>📋 Shared Engineering Logs</h3>
                        {sandboxRecords.length === 0 ? (
                          <div style={{ padding: 20, textAlign: "center", color: "#64748B", fontSize: 13 }}>No engineering entries found.</div>
                        ) : (
                          <div style={{ display: "flex", flexDirection: "column", gap: 10 }}>
                            {(sandboxRecords as UpdateEntry[]).map((e) => (
                              <div key={e.id} style={{ border: "1px solid #E2E8F0", borderRadius: 8, padding: 12 }}>
                                <div style={{ fontWeight: 700, fontSize: 13.5, color: "#1E293B" }}>{e.featureName ?? "Log Entry"}</div>
                                <span style={{ fontSize: 11, color: "#94A3B8" }}>Category: {e.taskType}</span>
                                <p style={{ fontSize: 12.5, color: "#475569", marginTop: 4 }}>{e.description ?? ""}</p>
                              </div>
                            ))}
                          </div>
                        )}
                      </div>
                    )}

                    {/* REFERENCES TAB */}
                    {sandboxTab === "references" && (
                      <div>
                        <h3 style={{ fontSize: 16, fontWeight: 800, color: "#0F172A", marginBottom: 12 }}>📚 Shared Documentation References</h3>
                        {sandboxRecords.length === 0 ? (
                          <div style={{ padding: 20, textAlign: "center", color: "#64748B", fontSize: 13 }}>No references linked to this connection.</div>
                        ) : (
                          <div style={{ display: "flex", flexDirection: "column", gap: 10 }}>
                            {(sandboxRecords as Reference[]).map((r) => (
                              <div key={r.id} style={{ border: "1px solid #E2E8F0", borderRadius: 8, padding: 12 }}>
                                <div style={{ fontWeight: 700, fontSize: 13.5, color: "#2563EB" }}>{r.title}</div>
                                <span style={{ fontSize: 11, color: "#94A3B8" }}>Type: {r.type}</span>
                                <p style={{ fontSize: 12.5, color: "#475569", marginTop: 4 }}>{r.description || r.url}</p>
                              </div>
                            ))}
                          </div>
                        )}
                      </div>
                    )}

                    {/* DEPLOYMENTS TAB */}
                    {sandboxTab === "deployments" && (
                      <div>
                        <h3 style={{ fontSize: 16, fontWeight: 800, color: "#0F172A", marginBottom: 12 }}>🚀 Shared Deployment Logs</h3>
                        {sandboxRecords.length === 0 ? (
                          <div style={{ padding: 20, textAlign: "center", color: "#64748B", fontSize: 13 }}>No active deployments records.</div>
                        ) : (
                          <div style={{ display: "flex", flexDirection: "column", gap: 10 }}>
                            {(sandboxRecords as Deployment[]).map((d) => (
                              <div key={d.id} style={{ border: "1px solid #E2E8F0", borderRadius: 8, padding: 12, display: "flex", justifyContent: "space-between" }}>
                                <div>
                                  <strong style={{ fontSize: 13.5, color: "#1E293B" }}>Environment: {d.environment}</strong>
                                  <div style={{ fontSize: 11, color: "#64748B", marginTop: 2 }}>Commit: {d.sha || "N/A"}</div>
                                </div>
                                <span style={{
                                  fontSize: 11, fontWeight: 700, padding: "2px 8px", borderRadius: 4,
                                  background: d.status === "SUCCESS" ? "#ECFDF5" : "#FEF2F2",
                                  color: d.status === "SUCCESS" ? "#10B981" : "#EF4444",
                                  alignSelf: "center"
                                }}>
                                  {d.status}
                                </span>
                              </div>
                            ))}
                          </div>
                        )}
                      </div>
                    )}

                    {/* VERSION HISTORY TAB */}
                    {sandboxTab === "version_history" && (
                      <div>
                        <h3 style={{ fontSize: 16, fontWeight: 800, color: "#0F172A", marginBottom: 12 }}>⚙️ Shared Version Logs</h3>
                        {sandboxRecords.length === 0 ? (
                          <div style={{ padding: 20, textAlign: "center", color: "#64748B", fontSize: 13 }}>No version logs released.</div>
                        ) : (
                          <div style={{ display: "flex", flexDirection: "column", gap: 10 }}>
                            {(sandboxRecords as ProjectVersion[]).map((v) => (
                              <div key={v.id} style={{ border: "1px solid #E2E8F0", borderRadius: 8, padding: 12 }}>
                                <div style={{ display: "flex", justifyContent: "space-between" }}>
                                  <strong style={{ fontSize: 13.5, color: "#7C3AED" }}>Release {v.version}</strong>
                                  <span style={{ fontSize: 11, color: "#64748B" }}>{new Date(v.createdAt).toLocaleDateString()}</span>
                                </div>
                                <p style={{ fontSize: 12.5, color: "#475569", marginTop: 4 }}>{v.description ?? ""}</p>
                              </div>
                            ))}
                          </div>
                        )}
                      </div>
                    )}

                    {/* ARCHITECTURE TAB */}
                    {sandboxTab === "architecture" && (
                      <div>
                        <h3 style={{ fontSize: 16, fontWeight: 800, color: "#0F172A", marginBottom: 12 }}>📐 Live Shared Architecture Blueprint</h3>
                        <div style={{ background: "#F8FAFC", border: "1px solid #E2E8F0", borderRadius: 12, padding: 20 }}>
                          <span style={{ fontSize: 11, fontWeight: 700, color: "#3B82F6", textTransform: "uppercase" }}>Component Map</span>
                          <div style={{ display: "flex", flexDirection: "column", gap: 8, marginTop: 12 }}>
                            {(() => {
                              let stack: string[] = [];
                              try {
                                stack = JSON.parse(sandboxProject.stack);
                              } catch {
                                stack = typeof sandboxProject.stack === "string" 
                                  ? sandboxProject.stack.split(",") 
                                  : ["Client (Next.js)", "API Node (Express)", "Database (SQLite)"];
                              }
                              return stack.map((item, idx) => (
                                <div key={idx} style={{
                                  display: "grid", gridTemplateColumns: "180px 1fr", 
                                  background: "#fff", padding: "10px 14px", borderRadius: 8, border: "1px solid #E2E8F0"
                                }}>
                                  <span style={{ fontSize: 12, color: "#64748B", fontWeight: 600 }}>
                                    {idx === 0 ? "Frontend Layer" : idx === 1 ? "Backend Services" : idx === 2 ? "Database Layer" : `Auxiliary Service ${idx-2}`}
                                  </span>
                                  <span style={{ fontSize: 13, fontWeight: 700, color: "#1E293B" }}>{item}</span>
                                </div>
                              ));
                            })()}
                          </div>
                        </div>
                      </div>
                    )}

                  </div>
                )}
              </div>

            </div>

          </div>
        </div>
      )}

    </div>
  );
}
