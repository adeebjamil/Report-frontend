"use client";

import { useEffect, useState } from "react";
import { Plus, Loader2, Rocket, CheckCircle, XCircle, Clock, AlertCircle } from "lucide-react";
import { deploymentsApi, projectsApi, type Deployment, type Project } from "../../../lib/api";
import ExportDropdown from "../../../components/ui/ExportDropdown";
import { exportToCSV, exportToJSON, exportToPDF } from "../../../lib/exportUtils";

const STATUS_COLOR: Record<string, { bg: string; text: string }> = {
  SUCCESS:   { bg: "#D1FAE5", text: "#059669" },
  FAILED:    { bg: "#FEE2E2", text: "#DC2626" },
  RUNNING:   { bg: "#DBEAFE", text: "#2563EB" },
  PENDING:   { bg: "#FEF3C7", text: "#D97706" },
  CANCELLED: { bg: "#F1F5F9", text: "#94A3B8" },
};

const ENV_COLOR: Record<string, string> = {
  PRODUCTION: "#DC2626", STAGING: "#D97706", PREVIEW: "#7C3AED", DEVELOPMENT: "#059669",
};

const emptyForm = {
  projectId: "", environment: "STAGING", platform: "Vercel",
  branch: "main", sha: "", notes: "",
};

export default function DeploymentsPage() {
  const [deployments, setDeployments] = useState<Deployment[]>([]);
  const [projects,    setProjects]    = useState<Project[]>([]);
  const [total,       setTotal]       = useState(0);
  const [envFilter,   setEnvFilter]   = useState("");
  const [statusFilter,setStatusFilter]= useState("");
  const [projectFilter,setProjectFilter]= useState("");
  const [loading,     setLoading]     = useState(true);
  const [error,       setError]       = useState("");
  const [showForm,    setShowForm]    = useState(false);
  const [creating,    setCreating]    = useState(false);
  const [form,        setForm]        = useState(emptyForm);

  async function load() {
    setLoading(true);
    try {
      const res = await deploymentsApi.list({ environment: envFilter, status: statusFilter, projectId: projectFilter });
      setDeployments(res.data); setTotal(res.meta?.total ?? res.data.length);
    } catch (error: unknown) {
      setError(error instanceof Error ? error.message : "Failed to load deployments");
    } finally {
      setLoading(false);
    }
  }

  useEffect(() => {
    let cancelled = false;

    (async () => {
      setLoading(true);
      try {
        const [deploymentsResponse, projectsResponse] = await Promise.all([
          deploymentsApi.list({ environment: envFilter, status: statusFilter, projectId: projectFilter }),
          projectsApi.list(),
        ]);

        if (cancelled) return;

        setDeployments(deploymentsResponse.data);
        setTotal(deploymentsResponse.meta?.total ?? deploymentsResponse.data.length);
        setProjects(projectsResponse.data);
        setError("");
      } catch (error: unknown) {
        if (!cancelled) {
          setError(error instanceof Error ? error.message : "Failed to load deployments");
        }
      } finally {
        if (!cancelled) setLoading(false);
      }
    })();

    return () => {
      cancelled = true;
    };
  }, [envFilter, statusFilter, projectFilter]);

  async function create() {
    if (!form.projectId.trim() || !form.branch.trim()) return;
    setCreating(true);
    try {
      await deploymentsApi.create({ ...form, sha: form.sha || "HEAD" });
      setShowForm(false); setForm(emptyForm); await load();
    } catch (error: unknown) { setError(error instanceof Error ? error.message : "Failed to create deployment"); }
    finally { setCreating(false); }
  }

  const stats = {
    total:   deployments.length,
    success: deployments.filter((d) => d.status === "SUCCESS").length,
    failed:  deployments.filter((d) => d.status === "FAILED").length,
    running: deployments.filter((d) => d.status === "RUNNING").length,
  };

  return (
    <div>
      <div style={{ display: "flex", justifyContent: "space-between", alignItems: "flex-start", marginBottom: 24 }}>
        <div>
          <h1 style={{ fontSize: 22, fontWeight: 800, color: "var(--color-text-primary)", letterSpacing: "-0.03em" }}>Deployments</h1>
          <p style={{ fontSize: 14, color: "var(--color-text-muted)", marginTop: 4 }}>{total} deployment{total !== 1 ? "s" : ""} recorded</p>
        </div>
        <div style={{ display: "flex", gap: 10 }}>
          <ExportDropdown onExport={(format) => {
            const cols = ["Environment", "Platform", "Branch", "SHA", "Status", "Notes", "Created At"];
            const accs = ["environment", "platform", "branch", "sha", "status", "notes", "createdAt"];
            if (format === "csv") exportToCSV(deployments, "deployments_export", cols, accs);
            if (format === "json") exportToJSON(deployments, "deployments_export");
            if (format === "pdf") exportToPDF(deployments, "deployments_export", "Deployments Export", cols, accs);
          }} />
          <button className="btn btn-primary" onClick={() => setShowForm(true)}><Plus size={15} /> New Deployment</button>
        </div>
      </div>

      {/* Quick stats */}
      <div style={{ display: "grid", gridTemplateColumns: "repeat(4, 1fr)", gap: 12, marginBottom: 20 }}>
        {[
          { label: "Total", value: stats.total,   icon: <Rocket size={15} color="#2563EB" />,     color: "#2563EB" },
          { label: "Success", value: stats.success, icon: <CheckCircle size={15} color="#059669" />, color: "#059669" },
          { label: "Failed",  value: stats.failed,  icon: <XCircle size={15} color="#DC2626" />,    color: "#DC2626" },
          { label: "Running", value: stats.running, icon: <Clock size={15} color="#D97706" />,      color: "#D97706" },
        ].map((s) => (
          <div key={s.label} className="card" style={{ padding: 14, display: "flex", alignItems: "center", gap: 10 }}>
            <div style={{ width: 34, height: 34, borderRadius: 8, background: `${s.color}15`, display: "flex", alignItems: "center", justifyContent: "center" }}>{s.icon}</div>
            <div>
              <div style={{ fontWeight: 800, fontSize: 20, color: "var(--color-text-primary)" }}>{s.value}</div>
              <div style={{ fontSize: 11.5, color: "var(--color-text-muted)" }}>{s.label}</div>
            </div>
          </div>
        ))}
      </div>

      {/* Filters */}
      <div style={{ display: "flex", gap: 10, marginBottom: 20 }}>
        <select value={projectFilter} onChange={(e) => setProjectFilter(e.target.value)}
          style={{ padding: "0 12px", height: 36, borderRadius: 8, border: "1.5px solid var(--color-border)", background: "var(--color-muted)", fontSize: 13, color: "var(--color-text-primary)", cursor: "pointer" }}>
          <option value="">All Projects</option>
          {projects.map(p => <option key={p.id} value={p.id}>{p.name}</option>)}
        </select>
        {[
          { label: "Environment", value: envFilter, set: setEnvFilter, options: ["","PRODUCTION","STAGING","PREVIEW","DEVELOPMENT"] },
          { label: "Status",      value: statusFilter, set: setStatusFilter, options: ["","SUCCESS","FAILED","RUNNING","PENDING","CANCELLED"] },
        ].map((f) => (
          <select key={f.label} value={f.value} onChange={(e) => f.set(e.target.value)}
            style={{ padding: "0 12px", height: 36, borderRadius: 8, border: "1.5px solid var(--color-border)", background: "var(--color-muted)", fontSize: 13, color: "var(--color-text-primary)", cursor: "pointer" }}>
            {f.options.map((o) => <option key={o} value={o}>{o || `All ${f.label}s`}</option>)}
          </select>
        ))}
      </div>

      {error && <div style={{ color: "var(--color-destructive)", fontSize: 13, marginBottom: 12, display: "flex", gap: 6, alignItems: "center" }}><AlertCircle size={13} />{error}</div>}

      {/* Create Form */}
      {showForm && (
        <div className="card" style={{ padding: 20, marginBottom: 20 }}>
          <h3 style={{ fontSize: 15, fontWeight: 700, color: "var(--color-text-primary)", marginBottom: 14 }}>Record Deployment</h3>
          <div style={{ display: "grid", gridTemplateColumns: "1fr 1fr", gap: 12 }}>
            <select value={form.projectId} onChange={(e) => setForm({ ...form, projectId: e.target.value })} className="field">
              <option value="">-- Select Project * --</option>
              {projects.map(p => <option key={p.id} value={p.id}>{p.name}</option>)}
            </select>
            <select value={form.environment} onChange={(e) => setForm({ ...form, environment: e.target.value })} className="field">
              {["PRODUCTION","STAGING","PREVIEW","DEVELOPMENT"].map((e) => <option key={e}>{e}</option>)}
            </select>
            <input placeholder="Platform (Vercel, Render…)" value={form.platform} onChange={(e) => setForm({ ...form, platform: e.target.value })} className="field" />
            <input placeholder="Branch (e.g. main)" value={form.branch} onChange={(e) => setForm({ ...form, branch: e.target.value })} className="field" />
            <input placeholder="Commit SHA" value={form.sha} onChange={(e) => setForm({ ...form, sha: e.target.value })} className="field" />
            <input placeholder="Notes" value={form.notes} onChange={(e) => setForm({ ...form, notes: e.target.value })} className="field" />
          </div>
          <div style={{ display: "flex", gap: 10, marginTop: 14 }}>
            <button className="btn btn-primary" onClick={create} disabled={creating}>
              {creating && <Loader2 size={13} className="spin" />} Record
            </button>
            <button className="btn btn-ghost" onClick={() => setShowForm(false)}>Cancel</button>
          </div>
        </div>
      )}

      {/* Table */}
      {loading ? (
        <div style={{ display: "flex", justifyContent: "center", padding: 48 }}><Loader2 size={24} color="var(--color-primary)" className="spin" /></div>
      ) : deployments.length === 0 ? (
        <div style={{ textAlign: "center", padding: "60px 20px" }}>
          <Rocket size={40} color="var(--color-text-muted)" style={{ margin: "0 auto 12px" }} />
          <div style={{ fontWeight: 600, color: "var(--color-text-primary)" }}>No deployments recorded</div>
          <div style={{ fontSize: 13, color: "var(--color-text-muted)", marginTop: 4 }}>Start tracking your deployment history</div>
        </div>
      ) : (
        <div className="card" style={{ overflow: "hidden" }}>
          <table style={{ width: "100%", borderCollapse: "collapse", fontSize: 13 }}>
            <thead>
              <tr style={{ borderBottom: "1.5px solid var(--color-border)", background: "var(--color-muted)" }}>
                {["Project", "Environment", "Platform", "Branch", "Status", "Date"].map((h) => (
                  <th key={h} style={{ padding: "10px 14px", textAlign: "left", fontWeight: 600, fontSize: 12, color: "var(--color-text-muted)", whiteSpace: "nowrap" }}>{h}</th>
                ))}
              </tr>
            </thead>
            <tbody>
              {deployments.map((d, i) => {
                const sc = STATUS_COLOR[d.status] ?? { bg: "#F1F5F9", text: "#64748B" };
                return (
                  <tr key={d.id} style={{ borderBottom: i < deployments.length - 1 ? "1px solid var(--color-muted)" : "none" }}>
                    <td style={{ padding: "11px 14px", color: "var(--color-text-primary)", fontWeight: 500 }}>{d.project?.name ?? d.projectId.slice(0, 8)}</td>
                    <td style={{ padding: "11px 14px" }}>
                      <span style={{ fontSize: 11.5, fontWeight: 700, color: ENV_COLOR[d.environment] ?? "#64748B" }}>{d.environment}</span>
                    </td>
                    <td style={{ padding: "11px 14px", color: "var(--color-text-primary)" }}>{d.platform}</td>
                    <td style={{ padding: "11px 14px", color: "var(--color-text-primary)", fontFamily: "monospace", fontSize: 12 }}>{d.branch}</td>
                    <td style={{ padding: "11px 14px" }}>
                      <span style={{ padding: "3px 8px", borderRadius: 99, fontSize: 11.5, fontWeight: 600, background: sc.bg, color: sc.text }}>{d.status}</span>
                    </td>
                    <td style={{ padding: "11px 14px", color: "var(--color-text-muted)", fontSize: 12 }}>{new Date(d.createdAt).toLocaleString()}</td>
                  </tr>
                );
              })}
            </tbody>
          </table>
        </div>
      )}
      <style>{`.spin{animation:spin .8s linear infinite}@keyframes spin{to{transform:rotate(360deg)}}.field{padding:9px 12px;border:1.5px solid var(--color-border);border-radius:8px;font-size:13px;color:var(--color-text-primary);background:var(--color-muted);outline:none;width:100%;box-sizing:border-box}`}</style>
    </div>
  );
}
