"use client";

import { useEffect, useState } from "react";
import {
  FolderKanban, BrainCircuit, MessageSquare, Rocket,
  TrendingUp, Bug, CheckCircle, AlertCircle, Loader2, Plus, Inbox,
} from "lucide-react";
import { analyticsApi, activityApi, projectsApi, type AnalyticsSummary, type ActivityLog, type Project } from "../../../lib/api";
import { useAuth } from "../../../lib/auth-store";
import { useRouter } from "next/navigation";

// ─── Stat Card ────────────────────────────────────────────────────────────────
function StatCard({ label, value, sub, icon, color }: {
  label: string; value: number | string; sub?: string;
  icon: React.ReactNode; color: string;
}) {
  return (
    <div className="card" style={{ display: "flex", alignItems: "flex-start", gap: 14, padding: 20 }}>
      <div style={{
        width: 40, height: 40, borderRadius: 10,
        background: `${color}15`, display: "flex", alignItems: "center", justifyContent: "center", flexShrink: 0,
      }}>
        {icon}
      </div>
      <div>
        <div style={{ fontSize: 22, fontWeight: 800, color: "#0F172A", letterSpacing: "-0.03em" }}>{value}</div>
        <div style={{ fontSize: 12.5, fontWeight: 600, color: "#0F172A" }}>{label}</div>
        {sub && <div style={{ fontSize: 11.5, color: "#94A3B8", marginTop: 1 }}>{sub}</div>}
      </div>
    </div>
  );
}

// ─── Type icon helper ─────────────────────────────────────────────────────────
const typeConfig: Record<string, { color: string; label: string }> = {
  deploy:          { color: "#2563EB", label: "Deployed" },
  prompt_saved:    { color: "#7C3AED", label: "Prompt saved" },
  meeting_logged:  { color: "#059669", label: "Meeting logged" },
  project_created: { color: "#D97706", label: "Project created" },
  bug_fixed:       { color: "#DC2626", label: "Bug fixed" },
};

export default function DashboardPage() {
  const { user } = useAuth();
  const router = useRouter();
  const [summary,  setSummary]  = useState<AnalyticsSummary | null>(null);
  const [activity, setActivity] = useState<ActivityLog[]>([]);
  const [projects, setProjects] = useState<Project[]>([]);
  const [loading,  setLoading]  = useState(true);
  const [error,    setError]    = useState("");

  useEffect(() => {
    async function load() {
      try {
        const [s, a, p] = await Promise.all([
          analyticsApi.summary(),
          activityApi.feed(20),
          projectsApi.list({ limit: "6" }),
        ]);
        setSummary(s.data);
        setActivity(a.data);
        setProjects(p.data);
      } catch (error) {
        setError(error instanceof Error ? error.message : "Failed to load dashboard data.");
      } finally {
        setLoading(false);
      }
    }
    load();
  }, []);

  if (loading) return (
    <div style={{ display: "flex", alignItems: "center", justifyContent: "center", height: 300 }}>
      <Loader2 size={28} color="#2563EB" className="spin" />
      <style>{`.spin { animation: spin 0.8s linear infinite; } @keyframes spin { to { transform: rotate(360deg); } }`}</style>
    </div>
  );

  if (error) return (
    <div style={{ display: "flex", alignItems: "center", gap: 10, padding: 20, color: "#DC2626" }}>
      <AlertCircle size={18} /> <span>{error}</span>
    </div>
  );

  const statCards = summary ? [
    { label: "Total Projects",   value: summary.totalProjects,   sub: `${summary.activeProjects} active`,      icon: <FolderKanban size={18} color="#2563EB" />,  color: "#2563EB" },
    { label: "AI Prompts Saved", value: summary.totalPrompts,    sub: "in memory bank",                         icon: <BrainCircuit size={18} color="#7C3AED" />,  color: "#7C3AED" },
    { label: "Meetings Logged",  value: summary.totalMeetings,   sub: "with decisions tracked",                 icon: <MessageSquare size={18} color="#059669" />, color: "#059669" },
    { label: "Deployments",      value: summary.totalDeployments,sub: `${summary.deploySuccessRate}% success rate`, icon: <Rocket size={18} color="#D97706" />,   color: "#D97706" },
    { label: "Deploy Success",   value: `${summary.deploySuccessRate}%`, sub: `${summary.successDeployments} succeeded`, icon: <CheckCircle size={18} color="#059669" />, color: "#059669" },
    { label: "Open Bugs",        value: summary.openBugs,        sub: `${summary.bugResolutionRate}% resolved`, icon: <Bug size={18} color="#DC2626" />,          color: "#DC2626" },
  ] : [];

  return (
    <div>
      {/* Welcome */}
      <div style={{ marginBottom: 28 }}>
        <h1 style={{ fontSize: 22, fontWeight: 800, color: "#0F172A", letterSpacing: "-0.03em" }}>
          Good {getGreeting()}, {user?.name?.split(" ")[0] ?? "there"} 👋
        </h1>
        <p style={{ fontSize: 14, color: "#64748B", marginTop: 4 }}>
          Here is your engineering intelligence overview.
        </p>
      </div>

      {/* KPI Grid */}
      <div style={{ display: "grid", gridTemplateColumns: "repeat(auto-fill, minmax(200px, 1fr))", gap: 16, marginBottom: 28 }}>
        {statCards.map((c) => <StatCard key={c.label} {...c} />)}
      </div>

      <div style={{ display: "grid", gridTemplateColumns: "1fr 340px", gap: 20 }}>
        {/* Recent Projects */}
        <div className="card" style={{ padding: 20 }}>
          <div style={{ display: "flex", justifyContent: "space-between", alignItems: "center", marginBottom: 16 }}>
            <h2 style={{ fontSize: 15, fontWeight: 700, color: "#0F172A" }}>Recent Projects</h2>
            <button className="btn btn-ghost btn-sm" onClick={() => router.push("/projects")}>View all</button>
          </div>
          {projects.length === 0 ? (
            <EmptyState
              message="No projects yet"
              sub="Create your first project to start tracking"
              icon={FolderKanban}
              action={<button className="btn btn-primary btn-sm" onClick={() => router.push("/projects")}><Plus size={13} /> New Project</button>}
            />
          ) : (
            <div style={{ display: "flex", flexDirection: "column", gap: 10 }}>
              {projects.map((p) => (
                <div key={p.id} style={{
                  display: "flex", alignItems: "center", gap: 12,
                  padding: "10px 12px", borderRadius: 10,
                  background: "#F8FAFC", border: "1px solid #E2E8F0",
                }}>
                  <div style={{ flex: 1, minWidth: 0 }}>
                    <div style={{ fontWeight: 600, fontSize: 13.5, color: "#0F172A" }}>{p.name}</div>
                    <div style={{ fontSize: 11.5, color: "#94A3B8", marginTop: 1 }}>{p.description ?? "No description"}</div>
                  </div>
                  <span className={`badge badge-${statusColor(p.status)}`}>{p.status}</span>
                  {/* Progress bar */}
                  <div style={{ width: 60, height: 4, background: "#E2E8F0", borderRadius: 99 }}>
                    <div style={{ height: 4, width: `${p.progress}%`, background: "#2563EB", borderRadius: 99 }} />
                  </div>
                  <span style={{ fontSize: 11, color: "#64748B", flexShrink: 0 }}>{p.progress}%</span>
                </div>
              ))}
            </div>
          )}
        </div>

        {/* Activity Feed */}
        <div className="card" style={{ padding: 20 }}>
          <h2 style={{ fontSize: 15, fontWeight: 700, color: "#0F172A", marginBottom: 16 }}>Recent Activity</h2>
          {activity.length === 0 ? (
            <EmptyState message="No activity yet" sub="Your actions will appear here" icon={TrendingUp} />
          ) : (
            <div style={{ display: "flex", flexDirection: "column", gap: 0 }}>
              {activity.map((a, i) => {
                const cfg = typeConfig[a.type] ?? { color: "#64748B", label: a.type };
                return (
                  <div key={a.id} style={{
                    display: "flex", gap: 10, paddingBottom: 12,
                    borderBottom: i < activity.length - 1 ? "1px solid #F1F5F9" : "none",
                    marginBottom: i < activity.length - 1 ? 12 : 0,
                  }}>
                    <div style={{
                      width: 7, height: 7, borderRadius: "50%",
                      background: cfg.color, flexShrink: 0, marginTop: 5,
                    }} />
                    <div style={{ minWidth: 0 }}>
                      <div style={{ fontSize: 12.5, color: "#0F172A", fontWeight: 500, lineHeight: 1.4 }}>{a.message}</div>
                      <div style={{ fontSize: 11, color: "#94A3B8", marginTop: 2 }}>
                        {cfg.label} · {formatTime(a.createdAt)}
                      </div>
                    </div>
                  </div>
                );
              })}
            </div>
          )}
        </div>
      </div>
    </div>
  );
}

function EmptyState({ message, sub, action, icon: Icon = Inbox }: { message: string; sub?: string; action?: React.ReactNode; icon?: React.ComponentType<{ size?: number; strokeWidth?: number }> }) {
  return (
    <div style={{ display: "flex", flexDirection: "column", alignItems: "center", justifyContent: "center", textAlign: "center", padding: "32px 16px" }}>
      <div style={{
        width: 48, height: 48, borderRadius: 12,
        background: "#F8FAFC", border: "1px solid #E2E8F0",
        display: "flex", alignItems: "center", justifyContent: "center",
        color: "#94A3B8", marginBottom: 12,
        boxShadow: "0 1px 2px rgba(15,23,42,0.02)"
      }}>
        <Icon size={20} strokeWidth={1.75} />
      </div>
      <div style={{ fontWeight: 600, color: "#0F172A", fontSize: 13.5 }}>{message}</div>
      {sub && <div style={{ fontSize: 11.5, color: "#94A3B8", marginTop: 4, maxWidth: 220, lineHeight: 1.4 }}>{sub}</div>}
      {action && <div style={{ marginTop: 12 }}>{action}</div>}
    </div>
  );
}

function statusColor(s: string) {
  const m: Record<string, string> = { ACTIVE: "green", BUILDING: "blue", PAUSED: "yellow", DONE: "purple", ARCHIVED: "gray" };
  return m[s] ?? "gray";
}

function getGreeting() {
  const h = new Date().getHours();
  if (h < 12) return "morning"; if (h < 17) return "afternoon"; return "evening";
}

function formatTime(iso: string) {
  const d = new Date(iso);
  const diff = (Date.now() - d.getTime()) / 1000;
  if (diff < 60) return "just now";
  if (diff < 3600) return `${Math.floor(diff / 60)}m ago`;
  if (diff < 86400) return `${Math.floor(diff / 3600)}h ago`;
  return d.toLocaleDateString();
}
