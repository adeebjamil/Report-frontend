"use client";

import { useEffect, useState } from "react";
import Link from "next/link";
import { Plus, Search, Star, Archive, ExternalLink, GitBranch, Loader2, AlertCircle, FolderOpen } from "lucide-react";
import { projectsApi, type Project } from "../../../lib/api";
import ExportDropdown from "../../../components/ui/ExportDropdown";
import { exportToCSV, exportToJSON, exportToPDF } from "../../../lib/exportUtils";

const STATUS_OPTIONS = ["", "ACTIVE", "BUILDING", "PAUSED", "DONE", "ARCHIVED"];
const STATUS_COLOR: Record<string, string> = {
  ACTIVE: "#059669", BUILDING: "#2563EB", PAUSED: "#D97706", DONE: "#7C3AED", ARCHIVED: "#94A3B8",
};

export default function ProjectsPage() {
  const [projects, setProjects] = useState<Project[]>([]);
  const [total,    setTotal]    = useState(0);
  const [search,   setSearch]   = useState("");
  const [status,   setStatus]   = useState("");
  const [loading,  setLoading]  = useState(true);
  const [error,    setError]    = useState("");
  const [showForm, setShowForm] = useState(false);
  const [creating, setCreating] = useState(false);
  const [form,     setForm]     = useState({ name: "", description: "", stack: "", status: "ACTIVE", repoUrl: "", liveUrl: "" });

  async function load() {
    setLoading(true); setError("");
    try {
      const res = await projectsApi.list({ search, status, limit: "20" });
      setProjects(res.data); setTotal(res.meta?.total ?? res.data.length);
    } catch (error: unknown) {
      setError(error instanceof Error ? error.message : "Failed to load projects");
    }
    finally { setLoading(false); }
  }

  useEffect(() => {
    let cancelled = false;

    (async () => {
      setLoading(true);
      setError("");
      try {
        const res = await projectsApi.list({ search, status, limit: "20" });
        if (cancelled) return;
        setProjects(res.data);
        setTotal(res.meta?.total ?? res.data.length);
      } catch (error: unknown) {
        if (!cancelled) {
          setError(error instanceof Error ? error.message : "Failed to load projects");
        }
      } finally {
        if (!cancelled) setLoading(false);
      }
    })();

    return () => {
      cancelled = true;
    };
  }, [search, status]);

  async function createProject() {
    if (!form.name.trim()) return;
    setCreating(true);
    try {
      const stackArr = form.stack.split(",").map((s) => s.trim()).filter(Boolean);
      await projectsApi.create({ ...form, stack: JSON.stringify(stackArr) });
      setShowForm(false); setForm({ name: "", description: "", stack: "", status: "ACTIVE", repoUrl: "", liveUrl: "" });
      await load();
    } catch (error: unknown) { setError(error instanceof Error ? error.message : "Failed to create project"); }
    finally { setCreating(false); }
  }

  async function toggleStar(id: string) {
    await projectsApi.toggleStar(id);
    setProjects((prev) => prev.map((p) => p.id === id ? { ...p, isStarred: !p.isStarred } : p));
  }

  async function archiveProject(id: string) {
    await projectsApi.archive(id);
    setProjects((prev) => prev.filter((p) => p.id !== id));
  }

  return (
    <div>
      {/* Header */}
      <div style={{ display: "flex", justifyContent: "space-between", alignItems: "flex-start", marginBottom: 24 }}>
        <div>
          <h1 style={{ fontSize: 22, fontWeight: 800, color: "var(--color-text-primary)", letterSpacing: "-0.03em" }}>Projects</h1>
          <p style={{ fontSize: 14, color: "var(--color-text-muted)", marginTop: 4 }}>{total} project{total !== 1 ? "s" : ""} in your workspace</p>
        </div>
        <div style={{ display: "flex", gap: 10 }}>
          <ExportDropdown onExport={(format) => {
            const cols = ["Name", "Description", "Status", "Progress", "Repo URL", "Live URL"];
            const accs = ["name", "description", "status", "progress", "repoUrl", "liveUrl"];
            if (format === "csv") exportToCSV(projects, "projects_export", cols, accs);
            if (format === "json") exportToJSON(projects, "projects_export");
            if (format === "pdf") exportToPDF(projects, "projects_export", "Projects Export", cols, accs);
          }} />
          <button className="btn btn-primary" onClick={() => setShowForm(true)}>
            <Plus size={15} /> New Project
          </button>
        </div>
      </div>

      {/* Filters */}
      <div style={{ display: "flex", gap: 10, marginBottom: 20 }}>
        <div style={{ position: "relative", flex: 1, maxWidth: 340 }}>
          <Search size={14} color="var(--color-text-muted)" style={{ position: "absolute", left: 11, top: "50%", transform: "translateY(-50%)" }} />
          <input
            value={search} onChange={(e) => setSearch(e.target.value)}
            placeholder="Search projects…"
            style={{ width: "100%", paddingLeft: 32, paddingRight: 12, height: 36, borderRadius: 8, border: "1.5px solid var(--color-border)", background: "var(--color-muted)", fontSize: 13, outline: "none", color: "var(--color-text-primary)" }}
          />
        </div>
        <select value={status} onChange={(e) => setStatus(e.target.value)}
          style={{ padding: "0 12px", height: 36, borderRadius: 8, border: "1.5px solid var(--color-border)", background: "var(--color-muted)", fontSize: 13, color: "var(--color-text-primary)", cursor: "pointer" }}>
          {STATUS_OPTIONS.map((s) => <option key={s} value={s}>{s || "All Statuses"}</option>)}
        </select>
      </div>

      {error && <div style={{ color: "var(--color-destructive)", display: "flex", gap: 8, alignItems: "center", marginBottom: 16 }}><AlertCircle size={14} />{error}</div>}

      {/* Create Form */}
      {showForm && (
        <div className="card" style={{ padding: 20, marginBottom: 20 }}>
          <h3 style={{ fontSize: 15, fontWeight: 700, color: "var(--color-text-primary)", marginBottom: 14 }}>New Project</h3>
          <div style={{ display: "grid", gridTemplateColumns: "1fr 1fr", gap: 12 }}>
            <input placeholder="Project name *" value={form.name} onChange={(e) => setForm({ ...form, name: e.target.value })} className="input" />
            <select value={form.status} onChange={(e) => setForm({ ...form, status: e.target.value })} className="input">
              {STATUS_OPTIONS.filter(Boolean).map((s) => <option key={s}>{s}</option>)}
            </select>
            <input placeholder="Description" value={form.description} onChange={(e) => setForm({ ...form, description: e.target.value })} className="input" style={{ gridColumn: "1/-1" }} />
            <input placeholder="Tech stack (comma separated: Next.js, Node.js)" value={form.stack} onChange={(e) => setForm({ ...form, stack: e.target.value })} className="input" style={{ gridColumn: "1/-1" }} />
            <input placeholder="GitHub repo URL" value={form.repoUrl} onChange={(e) => setForm({ ...form, repoUrl: e.target.value })} className="input" />
            <input placeholder="Live URL" value={form.liveUrl} onChange={(e) => setForm({ ...form, liveUrl: e.target.value })} className="input" />
          </div>
          <div style={{ display: "flex", gap: 10, marginTop: 14 }}>
            <button className="btn btn-primary" onClick={createProject} disabled={creating}>
              {creating && <Loader2 size={13} className="spin" />} Create
            </button>
            <button className="btn btn-ghost" onClick={() => setShowForm(false)}>Cancel</button>
          </div>
        </div>
      )}

      {/* Projects Grid */}
      {loading ? (
        <div style={{ display: "flex", justifyContent: "center", padding: 48 }}><Loader2 size={24} color="var(--color-primary)" className="spin" /></div>
      ) : projects.length === 0 ? (
        <div style={{ textAlign: "center", padding: "60px 20px" }}>
          <FolderOpen size={40} color="var(--color-text-muted)" style={{ margin: "0 auto 12px" }} />
          <div style={{ fontWeight: 600, color: "var(--color-text-primary)" }}>No projects found</div>
          <div style={{ fontSize: 13, color: "var(--color-text-muted)", marginTop: 4 }}>
            {search || status ? "Try a different search or filter" : "Create your first project to get started"}
          </div>
        </div>
      ) : (
        <div style={{ display: "grid", gridTemplateColumns: "repeat(auto-fill, minmax(300px, 1fr))", gap: 16 }}>
          {projects.map((p) => {
            const stack = safeParseJSON(p.stack, []);
            return (
              <div key={p.id} className="card" style={{ padding: 20, display: "flex", flexDirection: "column", gap: 12 }}>
                <div style={{ display: "flex", justifyContent: "space-between", alignItems: "flex-start" }}>
                  <div style={{ flex: 1 }}>
                    <div style={{ fontWeight: 700, fontSize: 15, color: "var(--color-text-primary)" }}>{p.name}</div>
                    <div style={{ fontSize: 12.5, color: "var(--color-text-muted)", marginTop: 2, lineHeight: 1.5 }}>{p.description ?? "No description"}</div>
                  </div>
                  <div style={{ display: "flex", gap: 4 }}>
                    <button onClick={() => toggleStar(p.id)} title="Star"
                      style={{ background: "none", border: "none", cursor: "pointer", padding: 4 }}>
                      <Star size={15} fill={p.isStarred ? "#F59E0B" : "none"} color={p.isStarred ? "#F59E0B" : "#CBD5E1"} />
                    </button>
                    <button onClick={() => archiveProject(p.id)} title="Archive"
                      style={{ background: "none", border: "none", cursor: "pointer", padding: 4 }}>
                      <Archive size={15} color="#CBD5E1" />
                    </button>
                  </div>
                </div>

                {/* Stack tags */}
                {stack.length > 0 && (
                  <div style={{ display: "flex", flexWrap: "wrap", gap: 5 }}>
                    {stack.slice(0, 5).map((t: string) => (
                      <span key={t} style={{
                        padding: "2px 8px", borderRadius: 99, fontSize: 11, fontWeight: 500,
                        background: "var(--color-accent)", color: "var(--color-primary)", border: "1px solid var(--color-border)",
                      }}>{t}</span>
                    ))}
                  </div>
                )}

                {/* Progress */}
                <div>
                  <div style={{ display: "flex", justifyContent: "space-between", marginBottom: 5 }}>
                    <span style={{ fontSize: 11, color: "var(--color-text-muted)" }}>Progress</span>
                    <span style={{ fontSize: 11, fontWeight: 600, color: "var(--color-text-primary)" }}>{p.progress}%</span>
                  </div>
                  <div style={{ height: 4, background: "var(--color-border)", borderRadius: 99 }}>
                    <div style={{ height: 4, width: `${p.progress}%`, background: STATUS_COLOR[p.status] ?? "#2563EB", borderRadius: 99, transition: "width 0.4s" }} />
                  </div>
                </div>

                {/* Footer */}
                <div style={{ display: "flex", justifyContent: "space-between", alignItems: "center" }}>
                  <span style={{ fontSize: 11.5, fontWeight: 600, color: STATUS_COLOR[p.status], background: `${STATUS_COLOR[p.status]}15`, padding: "3px 8px", borderRadius: 99 }}>{p.status}</span>
                  <div style={{ display: "flex", gap: 12, alignItems: "center" }}>
                    {p.repoUrl && <a href={p.repoUrl} target="_blank" rel="noreferrer"><GitBranch size={14} color="var(--color-text-muted)" /></a>}
                    {p.liveUrl && <a href={p.liveUrl} target="_blank" rel="noreferrer"><ExternalLink size={14} color="var(--color-text-muted)" /></a>}
                    <Link href={`/projects/${p.id}`} style={{ fontSize: 12, color: "var(--color-primary)", fontWeight: 600, textDecoration: "none" }}>
                      View Project →
                    </Link>
                  </div>
                </div>
              </div>
            );
          })}
        </div>
      )}
      <style>{`.spin{animation:spin .8s linear infinite}@keyframes spin{to{transform:rotate(360deg)}}.input{padding:9px 12px;border:1.5px solid var(--color-border);border-radius:8px;font-size:13px;color:var(--color-text-primary);background:var(--color-muted);outline:none;width:100%;box-sizing:border-box}`}</style>
    </div>
  );
}

function safeParseJSON(val: string, fallback: unknown) {
  try { return JSON.parse(val); } catch { return fallback; }
}
