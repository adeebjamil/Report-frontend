"use client";

import { useEffect, useState, FormEvent } from "react";
import { BookMarked, Plus, X, ExternalLink, Loader2, AlertCircle, GitBranch, FileText, Video, Globe, BookOpen } from "lucide-react";
import { referencesApi, projectsApi, Reference, Project } from "../../../lib/api";
import ExportDropdown from "../../../components/ui/ExportDropdown";
import { exportToCSV, exportToJSON, exportToPDF } from "../../../lib/exportUtils";

const REF_TYPES = ["DOCS","GITHUB","STACKOVERFLOW","VIDEO","BLOG","ARCHITECTURE","OTHER"];
const TYPE_COLOR: Record<string,string> = {
  DOCS:"#2563EB", GITHUB:"#374151", STACKOVERFLOW:"#F97316", VIDEO:"#EF4444",
  BLOG:"#10B981", ARCHITECTURE:"#7C3AED", OTHER:"#6B7280",
};
const TYPE_ICON: Record<string,React.ReactNode> = {
  DOCS:<FileText size={13}/>, GITHUB:<GitBranch size={13}/>, STACKOVERFLOW:<Globe size={13}/>,
  VIDEO:<Video size={13}/>, BLOG:<BookOpen size={13}/>, ARCHITECTURE:<FileText size={13}/>, OTHER:<Globe size={13}/>,
};

interface RForm { projectId:string; title:string; url:string; type:string; description:string; notes:string; wasHelpful:boolean; }
const EMPTY:RForm={ projectId:"", title:"", url:"", type:"DOCS", description:"", notes:"", wasHelpful:true };

export default function ReferencesPage() {
  const [refs,     setRefs]     = useState<Reference[]>([]);
  const [projects, setProjects] = useState<Project[]>([]);
  const [loading,  setLoading]  = useState(true);
  const [error,    setError]    = useState("");
  const [showForm, setShowForm] = useState(false);
  const [form,     setForm]     = useState<RForm>(EMPTY);
  const [saving,   setSaving]   = useState(false);
  const [filterType, setFilterType] = useState("");
  const [projectFilter, setProjectFilter] = useState("");

  async function load() {
    try {
      setLoading(true); setError("");
      const [rRes, pRes] = await Promise.all([
        referencesApi.list({
          ...(filterType && { type: filterType }),
          ...(projectFilter && { projectId: projectFilter }),
        }),
        projectsApi.list({ limit:"100" }),
      ]);
      setRefs(rRes.data  ?? []);
      setProjects(pRes.data ?? []);
    } catch(e:any){ setError(e.message); }
    finally { setLoading(false); }
  }
  useEffect(()=>{ load(); },[filterType, projectFilter]);

  async function submit(e:FormEvent) {
    e.preventDefault();
    if (!form.title) return;
    setSaving(true);
    try {
      await referencesApi.create({ ...form, projectId: form.projectId||undefined });
      setShowForm(false); setForm(EMPTY); load();
    } catch(e:any){ alert(e.message); }
    finally { setSaving(false); }
  }

  async function remove(id:string) {
    if (!confirm("Delete this reference?")) return;
    await referencesApi.remove(id); load();
  }

  const f=<K extends keyof RForm>(k:K,v:RForm[K])=>setForm(p=>({...p,[k]:v}));

  return (
    <div style={{ padding:"28px 32px", maxWidth:1100, margin:"0 auto" }}>
      <div style={{ display:"flex", justifyContent:"space-between", alignItems:"flex-start", marginBottom:28 }}>
        <div>
          <h1 style={{ fontSize:22, fontWeight:800, color:"#0F172A", letterSpacing:"-0.03em", display:"flex", alignItems:"center", gap:8 }}>
            <BookMarked size={22} color="#2563EB"/> Reference Memory
          </h1>
          <p style={{ fontSize:13, color:"#64748B", marginTop:4 }}>
            All docs, GitHub links, blog articles, and resources — searchable forever.
          </p>
        </div>
        <div style={{ display: "flex", gap: 10 }}>
          <ExportDropdown onExport={(format) => {
            const cols = ["Title", "Type", "URL", "Description", "Notes", "Helpful", "Created At"];
            const accs = ["title", "type", "url", "description", "notes", "wasHelpful", "createdAt"];
            if (format === "csv") exportToCSV(refs, "references_export", cols, accs);
            if (format === "json") exportToJSON(refs, "references_export");
            if (format === "pdf") exportToPDF(refs, "references_export", "References Export", cols, accs);
          }} />
          <button onClick={()=>setShowForm(true)} style={btn("#2563EB")}><Plus size={14}/> Add Reference</button>
        </div>
      </div>

      <div style={{ display:"flex", gap:8, marginBottom:20, flexWrap:"wrap", alignItems: "center" }}>
        <select value={projectFilter} onChange={e=>setProjectFilter(e.target.value)} 
          style={{ padding:"5px 12px", height:32, borderRadius:20, border:"1.5px solid #E2E8F0", background:"#fff", fontSize:12, fontWeight:600, color:"#64748B", cursor:"pointer", outline:"none" }}>
          <option value="">All Projects</option>
          {projects.map(p => <option key={p.id} value={p.id}>{p.name}</option>)}
        </select>
        {["", ...REF_TYPES].map(t=>(
          <button key={t} onClick={()=>setFilterType(t)}
            style={{ padding:"5px 13px", borderRadius:20, border:"1.5px solid", borderColor:filterType===t?"#2563EB":"#E2E8F0", background:filterType===t?"#EFF6FF":"#fff", color:filterType===t?"#2563EB":"#64748B", fontSize:12, fontWeight:600, cursor:"pointer", display:"flex", alignItems:"center", gap:5 }}>
            {t ? <>{TYPE_ICON[t]} {t}</> : "All Types"}
          </button>
        ))}
        <span style={{ marginLeft:"auto", fontSize:12.5, color:"#94A3B8" }}>{refs.length} references</span>
      </div>

      {error && <div style={errBox}><AlertCircle size={14}/> {error}</div>}
      {loading && <div style={{ textAlign:"center", padding:60 }}><Loader2 size={24} color="#94A3B8" style={{ animation:"spin 0.8s linear infinite" }}/></div>}

      {!loading && (
        <div style={{ display:"grid", gridTemplateColumns:"repeat(auto-fill,minmax(320px,1fr))", gap:14 }}>
          {refs.length===0 && (
            <div style={{ gridColumn:"1/-1", padding:56, textAlign:"center", color:"#94A3B8", background:"#fff", borderRadius:12, border:"1px solid #E2E8F0" }}>
              <BookMarked size={40} style={{ opacity:0.25, marginBottom:12 }}/>
              <p style={{ marginBottom:16 }}>No references saved yet.<br/>Add your first resource link.</p>
              <button onClick={()=>setShowForm(true)} style={btn("#2563EB")}>Add Reference</button>
            </div>
          )}

          {refs.map(r=>(
            <div key={r.id} style={{ background:"#fff", border:"1px solid #E2E8F0", borderRadius:12, padding:18, display:"flex", flexDirection:"column", gap:10 }}>
              <div style={{ display:"flex", justifyContent:"space-between", alignItems:"flex-start" }}>
                <div style={{ display:"flex", alignItems:"center", gap:7 }}>
                  <span style={{ color:TYPE_COLOR[r.type]||"#6B7280" }}>{TYPE_ICON[r.type]}</span>
                  <span style={{ fontSize:11, fontWeight:600, color:TYPE_COLOR[r.type]||"#6B7280", background:`${TYPE_COLOR[r.type]||"#6B7280"}15`, padding:"2px 8px", borderRadius:99 }}>{r.type}</span>
                </div>
                <div style={{ display:"flex", gap:6 }}>
                  {r.url && <a href={r.url} target="_blank" rel="noreferrer" style={{ color:"#2563EB", display:"flex", alignItems:"center", gap:3, fontSize:12 }} onClick={e=>e.stopPropagation()}><ExternalLink size={12}/> Open</a>}
                  <button onClick={()=>remove(r.id)} style={{ background:"none", border:"none", cursor:"pointer", color:"#94A3B8", padding:"2px 4px" }}><X size={13}/></button>
                </div>
              </div>

              <div>
                <div style={{ fontSize:14, fontWeight:700, color:"#0F172A", marginBottom:4 }}>{r.title}</div>
                {r.description && <div style={{ fontSize:12.5, color:"#64748B" }}>{r.description}</div>}
              </div>

              {r.url && <div style={{ fontSize:11.5, color:"#94A3B8", overflow:"hidden", textOverflow:"ellipsis", whiteSpace:"nowrap" }}>{r.url}</div>}
              {r.notes && <div style={{ fontSize:12, color:"#374151", background:"#F8FAFC", borderRadius:7, padding:"8px 10px", borderLeft:"3px solid #E2E8F0" }}>{r.notes}</div>}

              <div style={{ display:"flex", justifyContent:"space-between", alignItems:"center", marginTop:4 }}>
                {r.project && <span style={{ fontSize:11.5, color:"#94A3B8" }}>📁 {r.project.name}</span>}
                <span style={{ fontSize:11.5, color:r.wasHelpful?"#10B981":"#94A3B8", fontWeight:600 }}>{r.wasHelpful?"✓ Helpful":"Not Helpful"}</span>
                <span style={{ fontSize:11, color:"#94A3B8" }}>{new Date(r.createdAt).toLocaleDateString()}</span>
              </div>
            </div>
          ))}
        </div>
      )}

      {/* Modal */}
      {showForm && (
        <>
          <div onClick={()=>setShowForm(false)} style={{ position:"fixed", inset:0, background:"rgba(15,23,42,0.45)", zIndex:200 }}/>
          <div style={{ position:"fixed", top:"50%", left:"50%", transform:"translate(-50%,-50%)", background:"#fff", borderRadius:16, width:"min(600px,96vw)", maxHeight:"90vh", overflowY:"auto", boxShadow:"0 24px 64px rgba(15,23,42,0.22)", zIndex:201, padding:28 }}>
            <div style={{ display:"flex", justifyContent:"space-between", alignItems:"center", marginBottom:22 }}>
              <h2 style={{ fontSize:17, fontWeight:800, color:"#0F172A" }}>Add Reference</h2>
              <button onClick={()=>setShowForm(false)} style={{ background:"none", border:"none", cursor:"pointer" }}><X size={18} color="#64748B"/></button>
            </div>
            <form onSubmit={submit}>
              <div style={{ display:"flex", flexDirection:"column", gap:14 }}>
                <div><FL>Title *</FL><input value={form.title} onChange={e=>f("title",e.target.value)} required placeholder="e.g. Next.js App Router Docs" style={inp}/></div>
                <div><FL>URL</FL><input value={form.url} onChange={e=>f("url",e.target.value)} placeholder="https://…" style={inp}/></div>
                <div><FL>Type</FL>
                  <select value={form.type} onChange={e=>f("type",e.target.value)} style={inp}>
                    {REF_TYPES.map(t=><option key={t}>{t}</option>)}
                  </select>
                </div>
                <div><FL>Project (optional)</FL>
                  <select value={form.projectId} onChange={e=>f("projectId",e.target.value)} style={inp}>
                    <option value="">— None —</option>
                    {projects.map(p=><option key={p.id} value={p.id}>{p.name}</option>)}
                  </select>
                </div>
                <div><FL>Description</FL><textarea rows={2} value={form.description} onChange={e=>f("description",e.target.value)} placeholder="What is this reference about?" style={{ ...inp, resize:"vertical" }}/></div>
                <div><FL>Notes</FL><textarea rows={2} value={form.notes} onChange={e=>f("notes",e.target.value)} placeholder="What did this help solve?" style={{ ...inp, resize:"vertical" }}/></div>
                <label style={{ display:"flex", alignItems:"center", gap:7, fontSize:13, fontWeight:600, color:"#374151", cursor:"pointer" }}>
                  <input type="checkbox" checked={form.wasHelpful} onChange={e=>f("wasHelpful",e.target.checked)}/>
                  Was this reference helpful?
                </label>
              </div>
              <div style={{ display:"flex", gap:10, justifyContent:"flex-end", marginTop:22 }}>
                <button type="button" onClick={()=>setShowForm(false)} style={ghostBtn}>Cancel</button>
                <button type="submit" disabled={saving} style={btn("#2563EB")}>
                  {saving&&<Loader2 size={13} style={{ animation:"spin 0.8s linear infinite" }}/>} Save Reference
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
function FL({children}:{children:React.ReactNode}){ return <div style={{ fontSize:12, fontWeight:600, color:"#374151", marginBottom:5 }}>{children}</div>; }
function btn(bg:string): React.CSSProperties { return { display:"flex", alignItems:"center", gap:6, padding:"9px 18px", borderRadius:9, background:bg, color:"#fff", border:"none", fontSize:13, fontWeight:600, cursor:"pointer" }; }
const ghostBtn: React.CSSProperties = { padding:"8px 18px", borderRadius:8, border:"1.5px solid #E2E8F0", background:"#fff", color:"#374151", fontSize:13, fontWeight:600, cursor:"pointer" };
const inp: React.CSSProperties = { width:"100%", padding:"9px 12px", border:"1.5px solid #E2E8F0", borderRadius:8, fontSize:13, color:"#0F172A", background:"#F8FAFC", outline:"none", boxSizing:"border-box" };
const errBox: React.CSSProperties = { padding:14, background:"#FEF2F2", border:"1px solid #FECACA", borderRadius:10, color:"#DC2626", fontSize:13, marginBottom:16, display:"flex", alignItems:"center", gap:6 };
