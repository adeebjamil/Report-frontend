"use client";

import { useEffect, useState, FormEvent } from "react";
import { GitCommit, Plus, X, RotateCcw, CheckCircle2, FlaskConical, Loader2, AlertCircle, Tag } from "lucide-react";
import { versionsApi, projectsApi, ProjectVersion, Project } from "../../../lib/api";
import ExportDropdown from "../../../components/ui/ExportDropdown";
import { exportToCSV, exportToJSON, exportToPDF } from "../../../lib/exportUtils";

const LABELS      = ["STABLE","EXPERIMENTAL","REVERTED","FAILED","RELEASE"];
const LABEL_COLOR: Record<string,string> = {
  STABLE:"#10B981", EXPERIMENTAL:"#F59E0B", REVERTED:"#8B5CF6", FAILED:"#EF4444", RELEASE:"#8B5CF6",
};
const LABEL_ICON: Record<string,React.ReactNode> = {
  STABLE:       <CheckCircle2 size={12}/>,
  EXPERIMENTAL: <FlaskConical size={12}/>,
  REVERTED:     <RotateCcw    size={12}/>,
  FAILED:       <X            size={12}/>,
  RELEASE:      <Tag          size={12}/>,
};

interface VForm {
  projectId: string; version: string; label: string; description: string;
  whyChanged: string; whatFailed: string; whyRolledBack: string;
  isStable: boolean; isReverted: boolean;
}
const EMPTY: VForm = {
  projectId:"", version:"v1.0", label:"STABLE", description:"",
  whyChanged:"", whatFailed:"", whyRolledBack:"", isStable:true, isReverted:false,
};

export default function VersionsPage() {
  const [versions,  setVersions]  = useState<ProjectVersion[]>([]);
  const [projects,  setProjects]  = useState<Project[]>([]);
  const [loading,   setLoading]   = useState(true);
  const [error,     setError]     = useState("");
  const [showForm,  setShowForm]  = useState(false);
  const [form,      setForm]      = useState<VForm>(EMPTY);
  const [saving,    setSaving]    = useState(false);
  const [filterPrj, setFilterPrj] = useState("");
  const [expanded,  setExpanded]  = useState<string|null>(null);

  useEffect(() => {
    let cancelled = false;
    (async () => {
      try {
        setError("");
        const [vRes, pRes] = await Promise.all([
          versionsApi.list(filterPrj ? { projectId: filterPrj } : undefined),
          projectsApi.list({ limit:"100" }),
        ]);
        if (cancelled) return;
        setVersions(vRes.data ?? []);
        setProjects(pRes.data ?? []);
      } catch (e: unknown) {
        if (!cancelled) setError(e instanceof Error ? e.message : "Failed to load versions.");
      } finally {
        if (!cancelled) setLoading(false);
      }
    })();
    return () => { cancelled = true; };
  }, [filterPrj]);

  async function submit(e: FormEvent) {
    e.preventDefault();
    if (!form.projectId||!form.version) { alert("Project and version are required."); return; }
    setSaving(true);
    try {
      await versionsApi.create({ ...form });
      setShowForm(false); setForm(EMPTY);
      const [vRes, pRes] = await Promise.all([
        versionsApi.list(filterPrj ? { projectId: filterPrj } : undefined),
        projectsApi.list({ limit:"100" }),
      ]);
      setVersions(vRes.data ?? []);
      setProjects(pRes.data ?? []);
    } catch(e:unknown){ alert(e instanceof Error ? e.message : "Failed to save version."); }
    finally { setSaving(false); }
  }

  async function remove(id:string) {
    if (!confirm("Delete this version entry?")) return;
    await versionsApi.remove(id);
    const [vRes, pRes] = await Promise.all([
      versionsApi.list(filterPrj ? { projectId: filterPrj } : undefined),
      projectsApi.list({ limit:"100" }),
    ]);
    setVersions(vRes.data ?? []);
    setProjects(pRes.data ?? []);
  }

  const f = <K extends keyof VForm>(k:K, v:VForm[K]) => setForm(p=>({...p,[k]:v}));

  return (
    <div style={{ padding:"28px 32px", maxWidth:1100, margin:"0 auto" }}>
      <div style={{ display:"flex", justifyContent:"space-between", alignItems:"flex-start", marginBottom:28 }}>
        <div>
          <h1 style={{ fontSize:22, fontWeight:800, color:"var(--color-text-primary)", letterSpacing:"-0.03em", display:"flex", alignItems:"center", gap:8 }}>
            <GitCommit size={22} color="var(--color-primary)"/> Version History
          </h1>
          <p style={{ fontSize:13, color:"var(--color-text-muted)", marginTop:4 }}>
            Every version, rollback, and experiment — permanently preserved.
          </p>
        </div>
        <div style={{ display: "flex", gap: 10 }}>
          <ExportDropdown onExport={(format) => {
            const cols = ["Version", "Label", "Description", "Is Stable", "Is Reverted", "Created At"];
            const accs = ["version", "label", "description", "isStable", "isReverted", "createdAt"];
            if (format === "csv") exportToCSV(versions, "versions_export", cols, accs);
            if (format === "json") exportToJSON(versions, "versions_export");
            if (format === "pdf") exportToPDF(versions, "versions_export", "Versions Export", cols, accs);
          }} />
          <button onClick={()=>setShowForm(true)} style={btn("var(--color-primary)")}>
            <Plus size={14}/> New Version
          </button>
        </div>
      </div>

      {/* Project filter */}
      <div style={{ display:"flex", gap:8, marginBottom:20, flexWrap:"wrap", alignItems:"center" }}>
        <span style={{ fontSize:12, fontWeight:600, color:"var(--color-text-muted)" }}>Filter by project:</span>
        <select value={filterPrj} onChange={e=>setFilterPrj(e.target.value)}
          style={{ padding:"6px 12px", borderRadius:8, border:"1.5px solid var(--color-border)", fontSize:12.5, background:"var(--color-surface)", color:"var(--color-text-primary)" }}>
          <option value="">All Projects</option>
          {projects.map(p=><option key={p.id} value={p.id}>{p.name}</option>)}
        </select>
        <span style={{ marginLeft:"auto", fontSize:12.5, color:"var(--color-text-muted)" }}>{versions.length} versions</span>
      </div>

      {error && <div style={errBox}><AlertCircle size={14}/> {error}</div>}
      {loading && <div style={{ textAlign:"center", padding:60, color:"var(--color-text-muted)" }}><Loader2 size={24} style={{ animation:"spin 0.8s linear infinite" }}/></div>}

      {!loading && (
        <div style={{ display:"flex", flexDirection:"column", gap:10 }}>
          {versions.length===0 && (
            <div style={{ padding:56, textAlign:"center", color:"var(--color-text-muted)", background:"var(--color-surface)", borderRadius:12, border:"1px solid var(--color-border)" }}>
              <GitCommit size={40} style={{ opacity:0.25, marginBottom:12 }}/>
              <p style={{ marginBottom:16 }}>No version entries yet.<br/>Start documenting your project versions.</p>
              <button onClick={()=>setShowForm(true)} style={btn("var(--color-primary)")}>Add First Version</button>
            </div>
          )}

          {versions.map(v => (
            <div key={v.id} style={{ background:"var(--color-surface)", border:"1px solid var(--color-border)", borderRadius:12, overflow:"hidden" }}>
              {/* Row */}
              <div onClick={()=>setExpanded(expanded===v.id?null:v.id)}
                style={{ display:"flex", alignItems:"center", gap:14, padding:"14px 18px", cursor:"pointer" }}>
                {/* Version badge */}
                <div style={{ display:"flex", alignItems:"center", gap:6, minWidth:120 }}>
                  <div style={{ width:32, height:32, borderRadius:"50%", background:`${LABEL_COLOR[v.label]||"#6B7280"}18`, display:"flex", alignItems:"center", justifyContent:"center", color:LABEL_COLOR[v.label]||"#6B7280" }}>
                    {LABEL_ICON[v.label]}
                  </div>
                  <span style={{ fontSize:15, fontWeight:800, color:LABEL_COLOR[v.label]||"var(--color-text-primary)" }}>{v.version}</span>
                </div>

                <span style={{ fontSize:11, fontWeight:600, color:LABEL_COLOR[v.label]||"var(--color-text-muted)", background:`${LABEL_COLOR[v.label]||"#6B7280"}15`, padding:"2px 10px", borderRadius:99 }}>{v.label}</span>
                {v.project && <span style={{ fontSize:12.5, color:"var(--color-text-muted)" }}>📁 {v.project.name}</span>}
                <span style={{ flex:1, fontSize:12.5, color:"var(--color-text-primary)", overflow:"hidden", textOverflow:"ellipsis", whiteSpace:"nowrap" }}>{v.description||"—"}</span>
                <span style={{ fontSize:11.5, color:"var(--color-text-muted)", whiteSpace:"nowrap" }}>{new Date(v.createdAt).toLocaleDateString()}</span>
                {v.isReverted && <span style={{ fontSize:11, color:"#8B5CF6", fontWeight:600 }}>↩ Reverted</span>}
              </div>

              {/* Expanded */}
              {expanded===v.id && (
                <div style={{ borderTop:"1px solid var(--color-muted)", padding:"16px 20px", background:"var(--color-muted)" }}>
                  <div style={{ display:"grid", gridTemplateColumns:"repeat(3,1fr)", gap:14, marginBottom:12 }}>
                    {([["Why Changed",v.whyChanged],["What Failed",v.whatFailed],["Why Rolled Back",v.whyRolledBack]] as [string,string|undefined][]).filter(([,val])=>!!val).map(([label,val])=>(
                      <div key={label}>
                        <div style={{ fontSize:10.5, fontWeight:700, color:"var(--color-text-muted)", textTransform:"uppercase", letterSpacing:"0.06em", marginBottom:4 }}>{label}</div>
                        <div style={{ fontSize:12.5, color:"var(--color-text-primary)" }}>{val}</div>
                      </div>
                    ))}
                  </div>
                  {v.changes && (() => {
                    let parsed: string[] = [];
                    try { parsed = JSON.parse(v.changes); } catch { parsed = [v.changes]; }
                    return parsed.length > 0 ? (
                      <div style={{ marginBottom:12 }}>
                        <div style={{ fontSize:10.5, fontWeight:700, color:"var(--color-text-muted)", textTransform:"uppercase", letterSpacing:"0.06em", marginBottom:6 }}>Changes</div>
                        <ul style={{ margin:0, paddingLeft:18 }}>{parsed.map((c,i)=><li key={i} style={{ fontSize:12.5, color:"var(--color-text-primary)", marginBottom:3 }}>{c}</li>)}</ul>
                      </div>
                    ) : null;
                  })()}
                  <button onClick={ev=>{ev.stopPropagation();remove(v.id);}}
                    style={{ padding:"4px 12px", borderRadius:7, background:"#FEF2F2", border:"1px solid #FECACA", color:"var(--color-destructive)", fontSize:12, cursor:"pointer", display:"flex", alignItems:"center", gap:4 }}>
                    <X size={12}/> Delete
                  </button>
                </div>
              )}
            </div>
          ))}
        </div>
      )}

      {/* Modal */}
      {showForm && (
        <>
          <div onClick={()=>setShowForm(false)} style={{ position:"fixed", inset:0, background:"rgba(49,46,129,0.45)", zIndex:200 }}/>
          <div style={{ position:"fixed", top:"50%", left:"50%", transform:"translate(-50%,-50%)", background:"var(--color-surface)", borderRadius:16, width:"min(640px,96vw)", maxHeight:"90vh", overflowY:"auto", boxShadow:"0 24px 64px rgba(49,46,129,0.22)", zIndex:201, padding:28 }}>
            <div style={{ display:"flex", justifyContent:"space-between", alignItems:"center", marginBottom:22 }}>
              <h2 style={{ fontSize:17, fontWeight:800, color:"var(--color-text-primary)" }}>New Version Entry</h2>
              <button onClick={()=>setShowForm(false)} style={{ background:"none", border:"none", cursor:"pointer" }}><X size={18} color="var(--color-text-muted)"/></button>
            </div>
            <form onSubmit={submit}>
              <div style={{ display:"grid", gridTemplateColumns:"1fr 1fr", gap:14 }}>
                <div style={{ gridColumn:"1/-1" }}>
                  <FL>Project *</FL>
                  <select value={form.projectId} onChange={e=>f("projectId",e.target.value)} required style={inp}>
                    <option value="">— Select Project —</option>
                    {projects.map(p=><option key={p.id} value={p.id}>{p.name}</option>)}
                  </select>
                </div>
                <div><FL>Version *</FL><input value={form.version} onChange={e=>f("version",e.target.value)} required placeholder="v1.0, v2.1…" style={inp}/></div>
                <div><FL>Label</FL>
                  <select value={form.label} onChange={e=>f("label",e.target.value)} style={inp}>
                    {LABELS.map(l=><option key={l}>{l}</option>)}
                  </select>
                </div>
                {([["description","Description",true],["whyChanged","Why Changed",false],["whatFailed","What Failed",false],["whyRolledBack","Why Rolled Back",false]] as [keyof VForm,string,boolean][]).map(([key,label,full])=>(
                  <div key={key} style={{ gridColumn:full?"1/-1":undefined }}>
                    <FL>{label}</FL>
                    <textarea rows={full?3:2} value={form[key] as string} onChange={e=>f(key,e.target.value)} style={{ ...inp, resize:"vertical", minHeight:full?72:52 }} placeholder={`Enter ${label.toLowerCase()}…`}/>
                  </div>
                ))}
                <div style={{ gridColumn:"1/-1", display:"flex", gap:20 }}>
                  {([["isStable","Is Stable"],["isReverted","Is Reverted"]] as [keyof VForm,string][]).map(([key,label])=>(
                    <label key={key} style={{ display:"flex", alignItems:"center", gap:7, cursor:"pointer", fontSize:13, fontWeight:600, color:"var(--color-text-primary)" }}>
                      <input type="checkbox" checked={!!form[key]} onChange={e=>f(key,e.target.checked)}/>{label}
                    </label>
                  ))}
                </div>
              </div>
              <div style={{ display:"flex", gap:10, justifyContent:"flex-end", marginTop:22 }}>
                <button type="button" onClick={()=>setShowForm(false)} style={ghostBtn}>Cancel</button>
                <button type="submit" disabled={saving} style={btn("var(--color-primary)")}>
                  {saving&&<Loader2 size={13} style={{ animation:"spin 0.8s linear infinite" }}/>} Save Version
                </button>
              </div>
            </form>
          </div>
        </>
      )}
      <style>{`@keyframes spin{to{transform:rotate(360deg)}}`}</style>
    </div>
  );
}
function FL({children}:{children:React.ReactNode}){ return <div style={{ fontSize:12, fontWeight:600, color:"var(--color-text-primary)", marginBottom:5 }}>{children}</div>; }
function btn(bg:string): React.CSSProperties { return { display:"flex", alignItems:"center", gap:6, padding:"9px 18px", borderRadius:9, background:bg, color:"#fff", border:"none", fontSize:13, fontWeight:600, cursor:"pointer" }; }
const ghostBtn: React.CSSProperties = { padding:"8px 18px", borderRadius:8, border:"1.5px solid var(--color-border)", background:"var(--color-surface)", color:"var(--color-text-primary)", fontSize:13, fontWeight:600, cursor:"pointer" };
const inp: React.CSSProperties = { width:"100%", padding:"9px 12px", border:"1.5px solid var(--color-border)", borderRadius:8, fontSize:13, color:"var(--color-text-primary)", background:"var(--color-muted)", outline:"none", boxSizing:"border-box" };
const errBox: React.CSSProperties = { padding:14, background:"#FEF2F2", border:"1px solid #FECACA", borderRadius:10, color:"var(--color-destructive)", fontSize:13, marginBottom:16, display:"flex", alignItems:"center", gap:6 };
