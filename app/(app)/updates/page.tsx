"use client";

import { useEffect, useState, useCallback, FormEvent } from "react";
import {
  ClipboardList, Plus, X, ChevronDown, ChevronUp,
  CheckCircle2, RotateCcw, Clock, Loader2, AlertCircle,
} from "lucide-react";
import { updateEntriesApi, projectsApi, UpdateEntry, Project } from "../../../lib/api";
import ExportDropdown from "../../../components/ui/ExportDropdown";
import { exportToCSV, exportToJSON, exportToPDF } from "../../../lib/exportUtils";

// ── Constants ──────────────────────────────────────────────────────────────
const STATUS_COLOR: Record<string, string> = {
  IN_PROGRESS: "#F59E0B", COMPLETED: "#10B981", REVERTED: "#8B5CF6", FAILED: "#EF4444",
};
const TASK_COLORS: Record<string, string> = {
  FEATURE: "#2563EB", BUG_FIX: "#EF4444", OPTIMIZATION: "#10B981",
  REFACTOR: "#8B5CF6", TESTING: "#F59E0B", DEPLOYMENT: "#F97316",
  RESEARCH: "#06B6D4", OTHER: "#6B7280",
};
const TASK_TYPES  = ["FEATURE","BUG_FIX","OPTIMIZATION","REFACTOR","TESTING","DEPLOYMENT","RESEARCH","OTHER"];
const STATUS_OPTS = ["IN_PROGRESS","COMPLETED","REVERTED","FAILED"];

// Local form state type (includes projectId for form handling)
interface EntryForm {
  projectId: string; version: string; taskType: string; status: string;
  moduleName: string; featureName: string; startTime: string; endTime: string;
  totalHours: number; description: string; whatWasTried: string; issueFaced: string;
  rootCause: string; solutionApplied: string; wasSuccessful: boolean; wasReverted: boolean;
  aiPromptUsed: string; referencesTaken: string; codeReferences: string;
  dbChanges: string; apiChanges: string; uiChanges: string; deploymentImpact: string;
  testingNotes: string; performanceNotes: string; nextSteps: string; developerNotes: string;
}
const EMPTY_FORM: EntryForm = {
  projectId:"", version:"v1.0", taskType:"FEATURE", status:"IN_PROGRESS",
  moduleName:"", featureName:"", startTime:"", endTime:"", totalHours:0,
  description:"", whatWasTried:"", issueFaced:"", rootCause:"", solutionApplied:"",
  wasSuccessful:false, wasReverted:false, aiPromptUsed:"", referencesTaken:"",
  codeReferences:"", dbChanges:"", apiChanges:"", uiChanges:"", deploymentImpact:"",
  testingNotes:"", performanceNotes:"", nextSteps:"", developerNotes:"",
};

export default function UpdatesPage() {
  const [entries,      setEntries]      = useState<UpdateEntry[]>([]);
  const [projects,     setProjects]     = useState<Project[]>([]);
  const [loading,      setLoading]      = useState(true);
  const [error,        setError]        = useState("");
  const [showForm,     setShowForm]     = useState(false);
  const [expanded,     setExpanded]     = useState<string | null>(null);
  const [form,         setForm]         = useState<EntryForm>(EMPTY_FORM);
  const [saving,       setSaving]       = useState(false);
  const [filterStatus, setFilterStatus] = useState("");
  const [projectFilter, setProjectFilter] = useState("");

  const load = useCallback(async () => {
    try {
      setLoading(true); setError("");
      const [entRes, prjRes] = await Promise.all([
        updateEntriesApi.list({
          ...(filterStatus && { status: filterStatus }),
          ...(projectFilter && { projectId: projectFilter }),
        }),
        projectsApi.list({ limit: "100" }),
      ]);
      setEntries(entRes.data  ?? []);
      setProjects(prjRes.data ?? []);
    } catch (error) { setError(error instanceof Error ? error.message : "Failed to load update entries."); }
    finally { setLoading(false); }
  }, [filterStatus, projectFilter]);

  useEffect(() => { Promise.resolve().then(() => load()); }, [load]);

  async function handleSubmit(e: FormEvent) {
    e.preventDefault();
    if (!form.projectId) { alert("Please select a project."); return; }
    setSaving(true);
    try {
      await updateEntriesApi.create({ ...form });
      setShowForm(false); setForm(EMPTY_FORM); load();
    } catch (error) { alert(error instanceof Error ? error.message : "Failed to save entry."); }
    finally { setSaving(false); }
  }

  async function remove(id: string) {
    if (!confirm("Delete this entry?")) return;
    await updateEntriesApi.remove(id); load();
  }

  const f = <K extends keyof EntryForm>(k: K, v: EntryForm[K]) => setForm((p) => ({ ...p, [k]: v }));

  return (
    <div style={{ maxWidth: 1100, margin: "0 auto" }}>
      {/* Header */}
      <div style={{ display: "flex", justifyContent: "space-between", alignItems: "flex-start", marginBottom: 28 }}>
        <div>
          <h1 style={{ fontSize: 22, fontWeight: 800, color: "#0F172A", letterSpacing: "-0.03em", display:"flex", alignItems:"center", gap:8 }}>
            <ClipboardList size={22} color="#2563EB" /> Engineering Log
          </h1>
          <p style={{ fontSize: 13, color: "#64748B", marginTop: 4 }}>
            Every session, decision, debugging path, and solution — preserved permanently.
          </p>
        </div>
        <div style={{ display: "flex", gap: 10 }}>
          <ExportDropdown onExport={(format) => {
            const cols = ["Date", "Version", "Task Type", "Module", "Feature", "Hours", "Status", "Description"];
            const accs = ["date", "version", "taskType", "moduleName", "featureName", "totalHours", "status", "description"];
            if (format === "csv") exportToCSV(entries, "engineering_log_export", cols, accs);
            if (format === "json") exportToJSON(entries, "engineering_log_export");
            if (format === "pdf") exportToPDF(entries, "engineering_log_export", "Engineering Log Export", cols, accs);
          }} />
          <button onClick={() => setShowForm(true)} style={btnStyle("#2563EB")}>
            <Plus size={14} /> New Entry
          </button>
        </div>
      </div>

      {/* Filter bar */}
      <div style={{ display:"flex", gap:8, marginBottom:20, flexWrap:"wrap", alignItems:"center" }}>
        <select value={projectFilter} onChange={e=>setProjectFilter(e.target.value)}
          style={{ padding:"5px 12px", height:32, borderRadius:20, border:"1.5px solid #E2E8F0", background:"#fff", fontSize:12.5, fontWeight:600, color:"#64748B", cursor:"pointer", outline:"none" }}>
          <option value="">All Projects</option>
          {projects.map(p => <option key={p.id} value={p.id}>{p.name}</option>)}
        </select>
        {["", ...STATUS_OPTS].map((s) => (
          <button key={s} onClick={() => setFilterStatus(s)}
            style={{
              padding:"5px 14px", borderRadius:20, border:"1.5px solid",
              borderColor: filterStatus===s ? "#2563EB":"#E2E8F0",
              background:  filterStatus===s ? "#EFF6FF":"#fff",
              color:       filterStatus===s ? "#2563EB":"#64748B",
              fontSize:12.5, fontWeight:600, cursor:"pointer",
            }}>
            {s || "All Statuses"} {s && `(${entries.filter(e=>e.status===s).length})`}
          </button>
        ))}
        <span style={{ marginLeft:"auto", fontSize:12.5, color:"#94A3B8" }}>{entries.length} entries</span>
      </div>

      {error && <div style={errorBox}><AlertCircle size={14}/> {error}</div>}
      {loading && <div style={{ textAlign:"center", padding:60, color:"#94A3B8" }}><Loader2 size={24} style={{ animation:"spin 0.8s linear infinite" }}/></div>}

      {/* Table */}
      {!loading && (
        <div style={{ background:"#fff", border:"1px solid #E2E8F0", borderRadius:12, overflow:"hidden" }}>
          {/* Header row */}
          <div style={tableHead}>
            <span>Date</span><span>Version</span><span>Module</span>
            <span>Task Type</span><span>Hours</span><span>Status</span>
            <span style={{ gridColumn:"span 2" }}>Description</span>
          </div>

          {entries.length === 0 && (
            <div style={{ padding:56, textAlign:"center", color:"#94A3B8" }}>
              <ClipboardList size={40} style={{ opacity:0.25, marginBottom:12 }}/>
              <p style={{ marginBottom:16 }}>No engineering log entries yet.<br/>Start documenting your development journey.</p>
              <button onClick={() => setShowForm(true)} style={btnStyle("#2563EB")}>Add First Entry</button>
            </div>
          )}

          {entries.map((e, idx) => (
            <div key={e.id}>
              <div onClick={() => setExpanded(expanded===e.id ? null : e.id)}
                style={{
                  display:"grid", gridTemplateColumns:"110px 90px 130px 130px 80px 120px 1fr 36px",
                  padding:"12px 16px", borderBottom:"1px solid #F1F5F9",
                  background: expanded===e.id ? "#F8FAFC" : idx%2===0 ? "#fff":"#FAFAFA",
                  cursor:"pointer", alignItems:"center", transition:"background 0.15s",
                }}>
                <span style={{ fontSize:12, color:"#64748B" }}>{new Date(e.date).toLocaleDateString()}</span>
                <span style={{ fontSize:12, fontWeight:700, color:"#2563EB" }}>{e.version}</span>
                <span style={{ fontSize:12, color:"#374151", overflow:"hidden", textOverflow:"ellipsis", whiteSpace:"nowrap" }}>{e.moduleName||"—"}</span>
                <span><Chip text={e.taskType} color={TASK_COLORS[e.taskType]??""}/></span>
                <span style={{ fontSize:12, color:"#374151" }}>{e.totalHours}h</span>
                <span><Chip text={e.status} color={STATUS_COLOR[e.status]??""}/></span>
                <span style={{ fontSize:12, color:"#374151", overflow:"hidden", textOverflow:"ellipsis", whiteSpace:"nowrap", paddingRight:8 }}>{e.description||"—"}</span>
                <div style={{ display:"flex", alignItems:"center", justifyContent:"center" }}>
                  {expanded===e.id ? <ChevronUp size={14} color="#94A3B8"/> : <ChevronDown size={14} color="#94A3B8"/>}
                </div>
              </div>

              {/* Expanded */}
              {expanded===e.id && (
                <div style={{ background:"#F8FAFC", borderBottom:"1px solid #E2E8F0", padding:"20px 24px" }}>
                  <div style={{ display:"grid", gridTemplateColumns:"repeat(3,1fr)", gap:16, marginBottom:16 }}>
                    {([
                      ["What Was Tried",    e.whatWasTried],
                      ["Issue Faced",       e.issueFaced],
                      ["Root Cause",        e.rootCause],
                      ["Solution Applied",  e.solutionApplied],
                      ["AI Prompt Used",    e.aiPromptUsed],
                      ["References Taken",  e.referencesTaken],
                      ["Code References",   e.codeReferences],
                      ["DB Changes",        e.dbChanges],
                      ["API Changes",       e.apiChanges],
                      ["UI Changes",        e.uiChanges],
                      ["Deployment Impact", e.deploymentImpact],
                      ["Testing Notes",     e.testingNotes],
                      ["Performance Notes", e.performanceNotes],
                      ["Next Steps",        e.nextSteps],
                      ["Developer Notes",   e.developerNotes],
                    ] as [string,string|undefined][]).filter(([,v])=>!!v).map(([label,val])=>(
                      <div key={label}>
                        <div style={{ fontSize:10.5, fontWeight:700, color:"#94A3B8", textTransform:"uppercase", letterSpacing:"0.06em", marginBottom:4 }}>{label}</div>
                        <div style={{ fontSize:12.5, color:"#374151", whiteSpace:"pre-wrap" }}>{val}</div>
                      </div>
                    ))}
                  </div>
                  <div style={{ display:"flex", gap:14, alignItems:"center" }}>
                    <span style={{ display:"flex", alignItems:"center", gap:4, fontSize:12, color:e.wasSuccessful?"#10B981":"#94A3B8" }}>
                      <CheckCircle2 size={13}/> {e.wasSuccessful ? "Successful":"Not Successful"}
                    </span>
                    {e.wasReverted && <span style={{ display:"flex", alignItems:"center", gap:4, fontSize:12, color:"#8B5CF6" }}><RotateCcw size={13}/> Reverted</span>}
                    <span style={{ display:"flex", alignItems:"center", gap:4, fontSize:12, color:"#64748B" }}><Clock size={13}/> {e.totalHours}h</span>
                    {e.project && <span style={{ fontSize:12, color:"#64748B" }}>📁 {e.project.name}</span>}
                    <button onClick={(ev)=>{ ev.stopPropagation(); remove(e.id); }}
                      style={{ marginLeft:"auto", padding:"4px 12px", borderRadius:7, background:"#FEF2F2", border:"1px solid #FECACA", color:"#DC2626", fontSize:12, cursor:"pointer", display:"flex", alignItems:"center", gap:4 }}>
                      <X size={12}/> Delete
                    </button>
                  </div>
                </div>
              )}
            </div>
          ))}
        </div>
      )}

      {/* New Entry Modal */}
      {showForm && (
        <>
          <div onClick={()=>setShowForm(false)} style={{ position:"fixed", inset:0, background:"rgba(15,23,42,0.45)", zIndex:200 }}/>
          <div style={{ position:"fixed", top:"50%", left:"50%", transform:"translate(-50%,-50%)", background:"#fff", borderRadius:16, width:"min(780px,96vw)", maxHeight:"92vh", overflowY:"auto", boxShadow:"0 24px 64px rgba(15,23,42,0.22)", zIndex:201, padding:28 }}>
            <div style={{ display:"flex", justifyContent:"space-between", alignItems:"center", marginBottom:22 }}>
              <h2 style={{ fontSize:17, fontWeight:800, color:"#0F172A" }}>New Engineering Log Entry</h2>
              <button onClick={()=>setShowForm(false)} style={{ background:"none", border:"none", cursor:"pointer" }}><X size={18} color="#64748B"/></button>
            </div>
            <form onSubmit={handleSubmit}>
              <div style={{ display:"grid", gridTemplateColumns:"1fr 1fr", gap:14 }}>
                <div style={{ gridColumn:"1/-1" }}>
                  <FL>Project *</FL>
                  <select value={form.projectId} onChange={e=>f("projectId",e.target.value)} required style={inp}>
                    <option value="">— Select Project —</option>
                    {projects.map(p=><option key={p.id} value={p.id}>{p.name}</option>)}
                  </select>
                </div>
                <div><FL>Version</FL><input value={form.version} onChange={e=>f("version",e.target.value)} style={inp}/></div>
                <div><FL>Task Type</FL>
                  <select value={form.taskType} onChange={e=>f("taskType",e.target.value)} style={inp}>
                    {TASK_TYPES.map(t=><option key={t}>{t}</option>)}
                  </select>
                </div>
                <div><FL>Module Name</FL><input value={form.moduleName} onChange={e=>f("moduleName",e.target.value)} placeholder="e.g. Auth, Dashboard" style={inp}/></div>
                <div><FL>Feature Name</FL><input value={form.featureName} onChange={e=>f("featureName",e.target.value)} placeholder="e.g. Login Form" style={inp}/></div>
                <div><FL>Start Time</FL><input type="time" value={form.startTime} onChange={e=>f("startTime",e.target.value)} style={inp}/></div>
                <div><FL>End Time</FL><input type="time" value={form.endTime} onChange={e=>f("endTime",e.target.value)} style={inp}/></div>
                <div><FL>Total Hours</FL><input type="number" step="0.5" value={form.totalHours} onChange={e=>f("totalHours",Number(e.target.value))} style={inp}/></div>
                <div><FL>Status</FL>
                  <select value={form.status} onChange={e=>f("status",e.target.value)} style={inp}>
                    {STATUS_OPTS.map(s=><option key={s}>{s}</option>)}
                  </select>
                </div>

                {([
                  ["description","Description *",true,"gridColumn","1/-1"],
                  ["whatWasTried","What Was Tried",false],
                  ["issueFaced","Issue Faced",false],
                  ["rootCause","Root Cause",false],
                  ["solutionApplied","Solution Applied",false],
                  ["aiPromptUsed","AI Prompt Used",false],
                  ["referencesTaken","References Taken",false],
                  ["codeReferences","Code References",false],
                  ["dbChanges","DB Changes",false],
                  ["apiChanges","API Changes",false],
                  ["uiChanges","UI Changes",false],
                  ["deploymentImpact","Deployment Impact",false],
                  ["testingNotes","Testing Notes",false],
                  ["performanceNotes","Performance Notes",false],
                  ["nextSteps","Next Steps",false],
                  ["developerNotes","Developer Notes",false],
                ] as [keyof EntryForm, string, boolean, string?, string?][]).map(([key,label,full])=>(
                  <div key={key} style={{ gridColumn: full ? "1/-1" : undefined }}>
                    <FL>{label}</FL>
                    <textarea rows={full?3:2} value={form[key] as string}
                      onChange={e=>f(key,e.target.value)}
                      style={{ ...inp, resize:"vertical", minHeight:full?72:50 }}
                      placeholder={`Enter ${label.toLowerCase().replace(" *","")}…`}
                    />
                  </div>
                ))}

                <div style={{ gridColumn:"1/-1", display:"flex", gap:20 }}>
                  {([["wasSuccessful","Was Successful?"],["wasReverted","Was Reverted?"]] as [keyof EntryForm,string][]).map(([key,label])=>(
                    <label key={key} style={{ display:"flex", alignItems:"center", gap:7, cursor:"pointer", fontSize:13, fontWeight:600, color:"#374151" }}>
                      <input type="checkbox" checked={!!form[key]} onChange={e=>f(key,e.target.checked)}/>
                      {label}
                    </label>
                  ))}
                </div>
              </div>

              <div style={{ display:"flex", gap:10, justifyContent:"flex-end", marginTop:22 }}>
                <button type="button" onClick={()=>setShowForm(false)} style={{ padding:"8px 18px", borderRadius:8, border:"1.5px solid #E2E8F0", background:"#fff", color:"#374151", fontSize:13, fontWeight:600, cursor:"pointer" }}>Cancel</button>
                <button type="submit" disabled={saving} style={btnStyle("#2563EB")}>
                  {saving && <Loader2 size={13} style={{ animation:"spin 0.8s linear infinite" }}/>} Save Entry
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

function Chip({ text, color }: { text: string; color: string }) {
  return (
    <span style={{ fontSize:11, fontWeight:600, color, background:`${color}18`, padding:"2px 8px", borderRadius:99, display:"inline-block" }}>
      {text.replace(/_/g," ")}
    </span>
  );
}
function FL({ children }: { children: React.ReactNode }) {
  return <div style={{ fontSize:12, fontWeight:600, color:"#374151", marginBottom:5 }}>{children}</div>;
}
function btnStyle(bg: string): React.CSSProperties {
  return { display:"flex", alignItems:"center", gap:6, padding:"9px 18px", borderRadius:9, background:bg, color:"#fff", border:"none", fontSize:13, fontWeight:600, cursor:"pointer" };
}
const inp: React.CSSProperties = { width:"100%", padding:"9px 12px", border:"1.5px solid #E2E8F0", borderRadius:8, fontSize:13, color:"#0F172A", background:"#F8FAFC", outline:"none", boxSizing:"border-box" };
const tableHead: React.CSSProperties = { display:"grid", gridTemplateColumns:"110px 90px 130px 130px 80px 120px 1fr 36px", padding:"10px 16px", background:"#F8FAFC", borderBottom:"1px solid #E2E8F0", fontSize:11, fontWeight:700, color:"#94A3B8", letterSpacing:"0.05em", textTransform:"uppercase" };
const errorBox: React.CSSProperties = { padding:14, background:"#FEF2F2", border:"1px solid #FECACA", borderRadius:10, color:"#DC2626", fontSize:13, marginBottom:16, display:"flex", alignItems:"center", gap:6 };
