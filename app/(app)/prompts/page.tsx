"use client";

import { useEffect, useState } from "react";
import { Plus, Search, Star, Trash2, Copy, Loader2, BrainCircuit, FolderOpen } from "lucide-react";
import { promptsApi, projectsApi, type Prompt, type Project } from "../../../lib/api";
import ExportDropdown from "../../../components/ui/ExportDropdown";
import { exportToCSV, exportToJSON, exportToPDF } from "../../../lib/exportUtils";

const CATEGORIES = ["", "AUTH","UI_UX","BACKEND","DATABASE","DEVOPS","ARCHITECTURE","DEBUGGING","TESTING","GENERAL"];
const MODELS     = ["", "GPT4O","GPT4","CLAUDE_35_SONNET","CLAUDE_3_OPUS","GEMINI_15_PRO","GEMINI_10_PRO","LLAMA3"];
const MODEL_COLOR: Record<string, string> = {
  GPT4O: "#059669", GPT4: "#2563EB", CLAUDE_35_SONNET: "#7C3AED",
  CLAUDE_3_OPUS: "#D97706", GEMINI_15_PRO: "#0EA5E9", GEMINI_10_PRO: "#0EA5E9", LLAMA3: "#DC2626",
};

const emptyForm = { title: "", content: "", category: "GENERAL", model: "GPT4O", tags: "", projectId: "" };

export default function PromptsPage() {
  const [prompts,  setPrompts]  = useState<Prompt[]>([]);
  const [projects, setProjects] = useState<Project[]>([]);
  const [total,    setTotal]    = useState(0);
  const [search,   setSearch]   = useState("");
  const [category, setCategory] = useState("");
  const [model,    setModel]    = useState("");
  const [projectFilter, setProjectFilter] = useState("");
  const [loading,  setLoading]  = useState(true);
  const [error,    setError]    = useState("");
  const [showForm, setShowForm] = useState(false);
  const [creating, setCreating] = useState(false);
  const [form,     setForm]     = useState(emptyForm);
  const [expanded, setExpanded] = useState<string | null>(null);

  async function load() {
    setLoading(true);
    try {
      const res = await promptsApi.list({ search, category, model, projectId: projectFilter });
      setPrompts(res.data); setTotal(res.meta?.total ?? res.data.length);
    } catch (error: unknown) { setError(error instanceof Error ? error.message : "Failed to load prompts"); }
    finally { setLoading(false); }
  }

  useEffect(() => {
    let cancelled = false;

    (async () => {
      setLoading(true);
      try {
        const [promptResponse, projectResponse] = await Promise.all([
          promptsApi.list({ search, category, model, projectId: projectFilter }),
          projectsApi.list(),
        ]);

        if (cancelled) return;

        setPrompts(promptResponse.data);
        setTotal(promptResponse.meta?.total ?? promptResponse.data.length);
        setProjects(projectResponse.data);
        setError("");
      } catch (error: unknown) {
        if (!cancelled) setError(error instanceof Error ? error.message : "Failed to load prompts");
      } finally {
        if (!cancelled) setLoading(false);
      }
    })();

    return () => {
      cancelled = true;
    };
  }, [search, category, model, projectFilter]);

  async function create() {
    if (!form.title.trim() || !form.content.trim()) return;
    setCreating(true);
    try {
      const tagsArr = form.tags.split(",").map((t) => t.trim()).filter(Boolean);
      const toSend: Partial<Prompt> = { ...form, tags: tagsArr.join(",") };
      if (!toSend.projectId) delete toSend.projectId;
      await promptsApi.create(toSend);
      setShowForm(false); setForm(emptyForm); await load();
    } catch (error: unknown) { setError(error instanceof Error ? error.message : "Failed to create prompt"); }
    finally { setCreating(false); }
  }

  async function removePrompt(id: string) {
    await promptsApi.remove(id);
    setPrompts((prev) => prev.filter((p) => p.id !== id));
  }

  async function recordPromptUse(id: string) {
    await promptsApi.recordUse(id);
    setPrompts((prev) => prev.map((p) => p.id === id ? { ...p, useCount: p.useCount + 1 } : p));
  }

  function copyContent(content: string) {
    navigator.clipboard.writeText(content);
  }

  return (
    <div>
      <div style={{ display: "flex", justifyContent: "space-between", alignItems: "flex-start", marginBottom: 24 }}>
        <div>
          <h1 style={{ fontSize: 22, fontWeight: 800, color: "var(--color-text-primary)", letterSpacing: "-0.03em" }}>AI Prompt Library</h1>
          <p style={{ fontSize: 14, color: "var(--color-text-muted)", marginTop: 4 }}>{total} prompt{total !== 1 ? "s" : ""} in your memory bank</p>
        </div>
        <div style={{ display: "flex", gap: 10 }}>
          <ExportDropdown onExport={(format) => {
            const cols = ["Title", "Category", "Model", "Content", "Use Count", "Stars"];
            const accs = ["title", "category", "model", "content", "useCount", "stars"];
            if (format === "csv") exportToCSV(prompts, "prompts_export", cols, accs);
            if (format === "json") exportToJSON(prompts, "prompts_export");
            if (format === "pdf") exportToPDF(prompts, "prompts_export", "Prompts Export", cols, accs);
          }} />
          <button className="btn btn-primary" onClick={() => setShowForm(true)}><Plus size={15} /> Save Prompt</button>
        </div>
      </div>

      {/* Filters */}
      <div style={{ display: "flex", gap: 10, marginBottom: 20, flexWrap: "wrap" }}>
        <div style={{ position: "relative" }}>
          <Search size={14} color="var(--color-text-muted)" style={{ position: "absolute", left: 11, top: "50%", transform: "translateY(-50%)" }} />
          <input value={search} onChange={(e) => setSearch(e.target.value)} placeholder="Search prompts…"
            style={{ paddingLeft: 32, paddingRight: 12, height: 36, borderRadius: 8, border: "1.5px solid var(--color-border)", background: "var(--color-muted)", fontSize: 13, outline: "none", width: 280, color: "var(--color-text-primary)" }} />
        </div>
        <select value={projectFilter} onChange={(e) => setProjectFilter(e.target.value)} className="filter-select">
          <option value="">All Projects</option>
          {projects.map(p => <option key={p.id} value={p.id}>{p.name}</option>)}
        </select>
        <select value={category} onChange={(e) => setCategory(e.target.value)} className="filter-select">
          {CATEGORIES.map((c) => <option key={c} value={c}>{c || "All Categories"}</option>)}
        </select>
        <select value={model} onChange={(e) => setModel(e.target.value)} className="filter-select">
          {MODELS.map((m) => <option key={m} value={m}>{m || "All Models"}</option>)}
        </select>
      </div>

      {error && <div style={{ color: "var(--color-destructive)", fontSize: 13, marginBottom: 12 }}>{error}</div>}

      {/* Create Form */}
      {showForm && (
        <div className="card" style={{ padding: 20, marginBottom: 20 }}>
          <h3 style={{ fontSize: 15, fontWeight: 700, color: "var(--color-text-primary)", marginBottom: 14 }}>Save New Prompt</h3>
          <div style={{ display: "grid", gridTemplateColumns: "1fr 1fr", gap: 12 }}>
            <input placeholder="Title *" value={form.title} onChange={(e) => setForm({ ...form, title: e.target.value })} className="field-input" />
            <select value={form.projectId} onChange={(e) => setForm({ ...form, projectId: e.target.value })} className="field-input">
              <option value="">-- No Project --</option>
              {projects.map(p => <option key={p.id} value={p.id}>{p.name}</option>)}
            </select>
            <select value={form.category} onChange={(e) => setForm({ ...form, category: e.target.value })} className="field-input">
              {CATEGORIES.filter(Boolean).map((c) => <option key={c}>{c}</option>)}
            </select>
            <select value={form.model} onChange={(e) => setForm({ ...form, model: e.target.value })} className="field-input">
              {MODELS.filter(Boolean).map((m) => <option key={m}>{m}</option>)}
            </select>
            <textarea placeholder="Prompt content *" value={form.content} onChange={(e) => setForm({ ...form, content: e.target.value })}
              rows={5} className="field-input" style={{ gridColumn: "1/-1", resize: "vertical" }} />
            <input placeholder="Tags (comma separated)" value={form.tags} onChange={(e) => setForm({ ...form, tags: e.target.value })} className="field-input" style={{ gridColumn: "1/-1" }} />
          </div>
          <div style={{ display: "flex", gap: 10, marginTop: 14 }}>
            <button className="btn btn-primary" onClick={create} disabled={creating}>
              {creating && <Loader2 size={13} className="spin" />} Save Prompt
            </button>
            <button className="btn btn-ghost" onClick={() => setShowForm(false)}>Cancel</button>
          </div>
        </div>
      )}

      {/* Prompts List */}
      {loading ? (
        <div style={{ display: "flex", justifyContent: "center", padding: 48 }}><Loader2 size={24} color="var(--color-primary)" className="spin" /></div>
      ) : prompts.length === 0 ? (
        <div style={{ textAlign: "center", padding: "60px 20px" }}>
          <BrainCircuit size={40} color="var(--color-text-muted)" style={{ margin: "0 auto 12px" }} />
          <div style={{ fontWeight: 600, color: "var(--color-text-primary)" }}>No prompts saved yet</div>
          <div style={{ fontSize: 13, color: "var(--color-text-muted)", marginTop: 4 }}>Save your best AI prompts to build your memory bank</div>
        </div>
      ) : (
        <div style={{ display: "flex", flexDirection: "column", gap: 12 }}>
          {prompts.map((p) => {
            const tags = safeParseJSON(p.tags, []);
            const isExpanded = expanded === p.id;
            return (
              <div key={p.id} className="card" style={{ padding: 16 }}>
                <div style={{ display: "flex", gap: 12, alignItems: "flex-start" }}>
                  <div style={{ flex: 1, minWidth: 0 }}>
                    <div style={{ display: "flex", gap: 8, alignItems: "center", marginBottom: 6, flexWrap: "wrap" }}>
                      <span style={{ fontWeight: 700, fontSize: 14, color: "var(--color-text-primary)" }}>{p.title}</span>
                      <span style={{ fontSize: 10.5, fontWeight: 600, padding: "2px 7px", borderRadius: 99, background: `${MODEL_COLOR[p.model] ?? "var(--color-text-muted)"}15`, color: MODEL_COLOR[p.model] ?? "var(--color-text-muted)" }}>{p.model}</span>
                      <span style={{ fontSize: 10.5, color: "var(--color-text-muted)", background: "var(--color-muted)", padding: "2px 7px", borderRadius: 99 }}>{p.category}</span>
                      {p.project && (
                        <span style={{ fontSize: 10.5, color: "var(--color-primary)", background: "var(--color-accent)", padding: "2px 7px", borderRadius: 99, display: "inline-flex", alignItems: "center", gap: 3, fontWeight: 600 }}>
                          <FolderOpen size={10} /> {p.project.name}
                        </span>
                      )}
                    </div>
                    <div style={{
                      fontFamily: "monospace", fontSize: 12.5, color: "var(--color-text-primary)", background: "var(--color-muted)",
                      padding: "8px 10px", borderRadius: 8, lineHeight: 1.6, whiteSpace: "pre-wrap",
                      maxHeight: isExpanded ? "none" : 60, overflow: "hidden",
                    }}>
                      {p.content}
                    </div>
                    {p.content.length > 100 && (
                      <button onClick={() => setExpanded(isExpanded ? null : p.id)}
                        style={{ fontSize: 11.5, color: "var(--color-primary)", fontWeight: 600, background: "none", border: "none", cursor: "pointer", padding: "4px 0" }}>
                        {isExpanded ? "Show less" : "Show more"}
                      </button>
                    )}
                    {tags.length > 0 && (
                      <div style={{ display: "flex", gap: 5, marginTop: 8, flexWrap: "wrap" }}>
                        {tags.map((t: string) => (
                          <span key={t} style={{ fontSize: 11, padding: "2px 7px", borderRadius: 99, background: "var(--color-muted)", color: "var(--color-text-muted)" }}>#{t}</span>
                        ))}
                      </div>
                    )}
                  </div>
                  <div style={{ display: "flex", flexDirection: "column", gap: 6, flexShrink: 0 }}>
                    <button onClick={() => copyContent(p.content)} title="Copy" style={{ background: "none", border: "none", cursor: "pointer", padding: 4 }}>
                      <Copy size={14} color="var(--color-text-muted)" />
                    </button>
                    <button onClick={() => recordPromptUse(p.id)} title="Mark used" style={{ background: "none", border: "none", cursor: "pointer", padding: 4 }}>
                      <Star size={14} color={p.stars > 0 ? "#F59E0B" : "var(--color-text-muted)"} fill={p.stars > 0 ? "#F59E0B" : "none"} />
                    </button>
                    <button onClick={() => removePrompt(p.id)} title="Delete" style={{ background: "none", border: "none", cursor: "pointer", padding: 4 }}>
                      <Trash2 size={14} color="var(--color-text-muted)" />
                    </button>
                  </div>
                </div>
                <div style={{ display: "flex", gap: 12, marginTop: 10, fontSize: 11, color: "var(--color-text-muted)" }}>
                  <span>Used {p.useCount}x</span>
                  <span>★ {p.stars}</span>
                  <span>{new Date(p.createdAt).toLocaleDateString()}</span>
                </div>
              </div>
            );
          })}
        </div>
      )}
      <style>{`.spin{animation:spin .8s linear infinite}@keyframes spin{to{transform:rotate(360deg)}}.filter-select{padding:0 12px;height:36px;border-radius:8px;border:1.5px solid var(--color-border);background:var(--color-muted);font-size:13px;color:var(--color-text-primary);cursor:pointer}.field-input{padding:9px 12px;border:1.5px solid var(--color-border);border-radius:8px;font-size:13px;color:var(--color-text-primary);background:var(--color-muted);outline:none;width:100%;box-sizing:border-box}`}</style>
    </div>
  );
}

function safeParseJSON(val: string, fallback: unknown) {
  try { return JSON.parse(val); } catch { return fallback; }
}
