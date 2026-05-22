"use client";

import { useEffect, useState } from "react";
import { useParams, useRouter } from "next/navigation";
import { Loader2, ArrowLeft, GitBranch, ExternalLink, Users, BookOpen, FileText, Rocket, Edit } from "lucide-react";
import { projectsApi } from "../../../../lib/api";
import ExportDropdown from "../../../../components/ui/ExportDropdown";
import { exportSingleProjectJSON, exportSingleProjectCSV, exportSingleProjectPDF } from "../../../../lib/exportUtils";

type ProjectLog = {
  id: string;
  featureName?: string;
  moduleName?: string;
  wasSuccessful: boolean;
  description?: string;
  date: string;
  totalHours: number;
  version: string;
};

type DeploymentRecord = {
  id: string;
  platform: string;
  environment: string;
  branch?: string;
  sha?: string;
  status: string;
};

type ReferenceRecord = {
  id: string;
  url: string;
  title: string;
  type: string;
};

type MeetingRecord = {
  id: string;
  title: string;
  date: string;
  type: string;
};

type ProjectDetail = {
  id: string;
  name: string;
  description?: string;
  stack: string;
  status: string;
  progress: number;
  repoUrl?: string;
  liveUrl?: string;
  updateEntries?: ProjectLog[];
  deployments?: DeploymentRecord[];
  references?: ReferenceRecord[];
  meetings?: MeetingRecord[];
};

export default function ProjectOverviewPage() {
  const params = useParams();
  const router = useRouter();
  const [project, setProject] = useState<ProjectDetail | null>(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");
  const [showEdit, setShowEdit] = useState(false);
  const [updating, setUpdating] = useState(false);
  const [editForm, setEditForm] = useState({
    name: "",
    description: "",
    stack: "",
    status: "",
    progress: 0,
    repoUrl: "",
    liveUrl: "",
  });

  useEffect(() => {
    async function load() {
      try {
        const res = await projectsApi.getById(params.id as string);
        setProject(res.data);
        const stackArr = safeParseJSON(res.data.stack, []);
        setEditForm({
          name: res.data.name || "",
          description: res.data.description || "",
          stack: Array.isArray(stackArr) ? stackArr.join(", ") : "",
          status: res.data.status || "ACTIVE",
          progress: res.data.progress ?? 0,
          repoUrl: res.data.repoUrl || "",
          liveUrl: res.data.liveUrl || "",
        });
      } catch (error: unknown) {
        setError(error instanceof Error ? error.message : "Failed to load project");
      } finally {
        setLoading(false);
      }
    }
    if (params.id) load();
  }, [params.id]);

  async function updateProject() {
    if (!editForm.name.trim()) return;
    setUpdating(true);
    setError("");
    try {
      if (!project) {
        setError("No project loaded");
        setUpdating(false);
        return;
      }
      const stackArr = editForm.stack.split(",").map((s) => s.trim()).filter(Boolean);
      const res = await projectsApi.update(project.id, {
        ...editForm,
        stack: JSON.stringify(stackArr),
        progress: Number(editForm.progress),
      });
      setProject(res.data);
      setShowEdit(false);
    } catch (error: unknown) {
      setError(error instanceof Error ? error.message : "Failed to update project");
    } finally {
      setUpdating(false);
    }
  }

  if (loading) return <div style={{ display: "flex", justifyContent: "center", padding: 60 }}><Loader2 size={24} color="var(--color-primary)" className="spin" /></div>;
  if (error) return <div style={{ color: "var(--color-destructive)", padding: 40 }}>{error}</div>;
  if (!project) return null;

  const stack = safeParseJSON(project.stack, []) as string[];

  return (
    <div>
      <button onClick={() => router.back()} style={{ display: "flex", alignItems: "center", gap: 6, fontSize: 13, color: "var(--color-text-muted)", background: "none", border: "none", cursor: "pointer", marginBottom: 20 }}>
        <ArrowLeft size={14} /> Back to Projects
      </button>

      {/* Header */}
      <div className="card" style={{ padding: 24, marginBottom: 24 }}>
        <div style={{ display: "flex", justifyContent: "space-between", alignItems: "flex-start" }}>
          <div>
            <h1 style={{ fontSize: 24, fontWeight: 800, color: "var(--color-text-primary)", margin: 0, letterSpacing: "-0.02em" }}>{project.name}</h1>
            <p style={{ fontSize: 14, color: "var(--color-text-muted)", marginTop: 8 }}>{project.description || "No description provided."}</p>
          </div>
          <div style={{ display: "flex", gap: 10, alignItems: "center" }}>
            <span style={{ fontSize: 12, fontWeight: 600, padding: "4px 12px", borderRadius: 99, background: "var(--color-muted)", color: "var(--color-text-primary)" }}>
              {project.status}
            </span>
            <ExportDropdown onExport={(format) => {
              if (format === "csv") exportSingleProjectCSV(project);
              if (format === "json") exportSingleProjectJSON(project);
              if (format === "pdf") exportSingleProjectPDF(project);
            }} />
            <button className="btn btn-ghost btn-sm" onClick={() => setShowEdit(true)} style={{ display: "flex", alignItems: "center", gap: 6, padding: "4px 10px", height: 36 }}>
              <Edit size={13} /> Edit
            </button>
          </div>
        </div>

        <div style={{ display: "flex", gap: 20, marginTop: 24, padding: "16px 0", borderTop: "1px solid var(--color-border)", borderBottom: "1px solid var(--color-border)" }}>
          <div>
            <div style={{ fontSize: 11, color: "var(--color-text-muted)", fontWeight: 600, textTransform: "uppercase" }}>Progress</div>
            <div style={{ fontSize: 16, fontWeight: 700, color: "var(--color-text-primary)", marginTop: 4 }}>{project.progress}%</div>
          </div>
          <div>
            <div style={{ fontSize: 11, color: "var(--color-text-muted)", fontWeight: 600, textTransform: "uppercase" }}>Stack</div>
            <div style={{ display: "flex", gap: 6, marginTop: 4 }}>
              {stack.map((t: string) => (
                <span key={t} style={{ fontSize: 12, background: "var(--color-accent)", color: "var(--color-primary)", padding: "2px 8px", borderRadius: 4 }}>{t}</span>
              ))}
            </div>
          </div>
          <div style={{ marginLeft: "auto", display: "flex", gap: 12, alignItems: "center" }}>
            {project.repoUrl && (
              <a href={project.repoUrl} target="_blank" rel="noreferrer" style={{ display: "flex", alignItems: "center", gap: 6, fontSize: 13, color: "var(--color-text-primary)", textDecoration: "none" }}>
                <GitBranch size={15} /> Repository
              </a>
            )}
            {project.liveUrl && (
              <a href={project.liveUrl} target="_blank" rel="noreferrer" style={{ display: "flex", alignItems: "center", gap: 6, fontSize: 13, color: "var(--color-primary)", textDecoration: "none" }}>
                <ExternalLink size={15} /> Live App
              </a>
            )}
          </div>
        </div>
      </div>

      <div style={{ display: "grid", gridTemplateColumns: "2fr 1fr", gap: 24 }}>
        {/* Left Column: Logs & Deployments */}
        <div style={{ display: "flex", flexDirection: "column", gap: 24 }}>
          {/* Engineering Logs */}
          <section className="card" style={{ padding: 20 }}>
            <h2 style={{ fontSize: 16, fontWeight: 700, color: "var(--color-text-primary)", marginBottom: 16, display: "flex", alignItems: "center", gap: 8 }}>
              <FileText size={16} color="var(--color-primary)" /> Engineering Logs ({(project.updateEntries?.length ?? 0)})
            </h2>
            <div style={{ display: "flex", flexDirection: "column", gap: 12 }}>
              { (project.updateEntries?.length ?? 0) > 0 ? (project.updateEntries as ProjectLog[]).map((log) => (
                <div key={log.id} style={{ padding: 12, border: "1px solid var(--color-border)", borderRadius: 8 }}>
                  <div style={{ display: "flex", justifyContent: "space-between", marginBottom: 8 }}>
                    <span style={{ fontWeight: 600, fontSize: 14, color: "var(--color-text-primary)" }}>{log.featureName || log.moduleName}</span>
                    <span style={{ fontSize: 11, padding: "2px 8px", borderRadius: 99, background: log.wasSuccessful ? "#DCFCE7" : "#FEE2E2", color: log.wasSuccessful ? "#166534" : "#991B1B" }}>
                      {log.wasSuccessful ? "Success" : "Failed"}
                    </span>
                  </div>
                  <p style={{ fontSize: 13, color: "var(--color-text-primary)", margin: "0 0 8px 0" }}>{log.description}</p>
                  <div style={{ fontSize: 11, color: "var(--color-text-muted)" }}>
                    Logged on {new Date(log.date).toLocaleDateString()} • {log.totalHours} hours • Version {log.version}
                  </div>
                </div>
              )) : <div style={{ fontSize: 13, color: "var(--color-text-muted)" }}>No engineering logs yet.</div>}
            </div>
          </section>

          {/* Versions & Deployments */}
          <section className="card" style={{ padding: 20 }}>
            <h2 style={{ fontSize: 16, fontWeight: 700, color: "var(--color-text-primary)", marginBottom: 16, display: "flex", alignItems: "center", gap: 8 }}>
              <Rocket size={16} color="var(--color-primary)" /> Deployments ({(project.deployments?.length ?? 0)})
            </h2>
            <div style={{ display: "flex", flexDirection: "column", gap: 12 }}>
              { (project.deployments?.length ?? 0) > 0 ? (project.deployments as DeploymentRecord[]).map((d) => (
                <div key={d.id} style={{ padding: 12, background: "var(--color-muted)", borderRadius: 8, display: "flex", justifyContent: "space-between", alignItems: "center" }}>
                  <div>
                    <div style={{ fontWeight: 600, fontSize: 13, color: "var(--color-text-primary)" }}>{d.platform} ({d.environment})</div>
                    <div style={{ fontSize: 12, color: "var(--color-text-muted)", marginTop: 2 }}>Branch: {d.branch} • SHA: {d.sha}</div>
                  </div>
                  <span style={{ fontSize: 11, color: d.status === "SUCCESS" ? "#059669" : "#DC2626", fontWeight: 600 }}>{d.status}</span>
                </div>
              )) : <div style={{ fontSize: 13, color: "var(--color-text-muted)" }}>No deployments recorded.</div>}
            </div>
          </section>
        </div>

        {/* Right Column: References & Meetings */}
        <div style={{ display: "flex", flexDirection: "column", gap: 24 }}>
          {/* References */}
          <section className="card" style={{ padding: 20 }}>
            <h2 style={{ fontSize: 16, fontWeight: 700, color: "#0F172A", marginBottom: 16, display: "flex", alignItems: "center", gap: 8 }}>
              <BookOpen size={16} color="#059669" /> References ({(project.references?.length ?? 0)})
            </h2>
            <div style={{ display: "flex", flexDirection: "column", gap: 10 }}>
              { (project.references?.length ?? 0) > 0 ? (project.references ?? []).map((r) => (
                <a key={r.id} href={r.url} target="_blank" rel="noreferrer" style={{ padding: 10, border: "1px solid #E2E8F0", borderRadius: 8, textDecoration: "none", display: "block" }}>
                  <div style={{ fontWeight: 600, fontSize: 13, color: "#0F172A" }}>{r.title}</div>
                  <div style={{ fontSize: 11, color: "#2563EB", marginTop: 4 }}>{r.type}</div>
                </a>
              )) : <div style={{ fontSize: 13, color: "#94A3B8" }}>No references added.</div>}
            </div>
          </section>

          {/* Meetings */}
          <section className="card" style={{ padding: 20 }}>
            <h2 style={{ fontSize: 16, fontWeight: 700, color: "#0F172A", marginBottom: 16, display: "flex", alignItems: "center", gap: 8 }}>
              <Users size={16} color="#D97706" /> Meetings ({(project.meetings?.length ?? 0)})
            </h2>
            <div style={{ display: "flex", flexDirection: "column", gap: 10 }}>
              { (project.meetings?.length ?? 0) > 0 ? (project.meetings ?? []).map((m) => (
                <div key={m.id} style={{ padding: 10, background: "#F8FAFC", borderRadius: 8 }}>
                  <div style={{ fontWeight: 600, fontSize: 13, color: "#0F172A" }}>{m.title}</div>
                  <div style={{ fontSize: 11, color: "#64748B", marginTop: 4 }}>
                    {new Date(m.date).toLocaleDateString()} • {m.type}
                  </div>
                </div>
              )) : <div style={{ fontSize: 13, color: "#94A3B8" }}>No meetings logged.</div>}
            </div>
          </section>
        </div>
      </div>

      {/* Edit Modal */}
      {showEdit && (
        <div style={{
          position: "fixed", top: 0, left: 0, right: 0, bottom: 0,
          backgroundColor: "rgba(15, 23, 42, 0.4)", backdropFilter: "blur(4px)",
          display: "flex", justifyContent: "center", alignItems: "center", zIndex: 1000,
        }}>
          <div className="card" style={{ width: "100%", maxWidth: 500, padding: 24, display: "flex", flexDirection: "column", gap: 16 }}>
            <h3 style={{ fontSize: 17, fontWeight: 800, color: "#0F172A", margin: 0 }}>Edit Project</h3>
            
            <div style={{ display: "flex", flexDirection: "column", gap: 12 }}>
              <div>
                <label style={{ fontSize: 12, fontWeight: 600, color: "#475569", display: "block", marginBottom: 5 }}>Project Name *</label>
                <input placeholder="Project name" value={editForm.name} onChange={(e) => setEditForm({ ...editForm, name: e.target.value })} className="input" />
              </div>

              <div>
                <label style={{ fontSize: 12, fontWeight: 600, color: "#475569", display: "block", marginBottom: 5 }}>Description</label>
                <input placeholder="Description" value={editForm.description} onChange={(e) => setEditForm({ ...editForm, description: e.target.value })} className="input" />
              </div>

              <div>
                <label style={{ fontSize: 12, fontWeight: 600, color: "#475569", display: "block", marginBottom: 5 }}>Tech Stack (comma separated)</label>
                <input placeholder="e.g. Next.js, Node.js, SQLite" value={editForm.stack} onChange={(e) => setEditForm({ ...editForm, stack: e.target.value })} className="input" />
              </div>

              <div style={{ display: "grid", gridTemplateColumns: "1fr 1fr", gap: 12 }}>
                <div>
                  <label style={{ fontSize: 12, fontWeight: 600, color: "#475569", display: "block", marginBottom: 5 }}>Status</label>
                  <select value={editForm.status} onChange={(e) => setEditForm({ ...editForm, status: e.target.value })} className="input">
                    <option value="ACTIVE">ACTIVE</option>
                    <option value="BUILDING">BUILDING</option>
                    <option value="PAUSED">PAUSED</option>
                    <option value="DONE">DONE</option>
                    <option value="ARCHIVED">ARCHIVED</option>
                  </select>
                </div>

                <div>
                  <label style={{ fontSize: 12, fontWeight: 600, color: "#475569", display: "block", marginBottom: 5 }}>Progress ({editForm.progress}%)</label>
                  <input type="range" min="0" max="100" value={editForm.progress} onChange={(e) => setEditForm({ ...editForm, progress: Number(e.target.value) })} style={{ width: "100%", height: 36, accentColor: "#2563EB" }} />
                </div>
              </div>

              <div>
                <label style={{ fontSize: 12, fontWeight: 600, color: "#475569", display: "block", marginBottom: 5 }}>GitHub Repo URL</label>
                <input placeholder="https://github.com/..." value={editForm.repoUrl} onChange={(e) => setEditForm({ ...editForm, repoUrl: e.target.value })} className="input" />
              </div>

              <div>
                <label style={{ fontSize: 12, fontWeight: 600, color: "#475569", display: "block", marginBottom: 5 }}>Live Site URL</label>
                <input placeholder="https://..." value={editForm.liveUrl} onChange={(e) => setEditForm({ ...editForm, liveUrl: e.target.value })} className="input" />
              </div>
            </div>

            <div style={{ display: "flex", justifyContent: "flex-end", gap: 10, marginTop: 8 }}>
              <button className="btn btn-primary" onClick={updateProject} disabled={updating}>
                {updating && <Loader2 size={13} className="spin" />} Save Changes
              </button>
              <button className="btn btn-ghost" onClick={() => setShowEdit(false)}>Cancel</button>
            </div>
          </div>
        </div>
      )}

      <style>{`.spin{animation:spin .8s linear infinite}@keyframes spin{to{transform:rotate(360deg)}}.input{padding:9px 12px;border:1.5px solid #E2E8F0;border-radius:8px;font-size:13px;color:#0F172A;background:#F8FAFC;outline:none;width:100%;box-sizing:border-box}`}</style>
    </div>
  );
}

function safeParseJSON(val: string, fallback: unknown) {
  try { return JSON.parse(val); } catch { return fallback; }
}
