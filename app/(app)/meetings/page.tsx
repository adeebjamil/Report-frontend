"use client";

import { useEffect, useState, useCallback } from "react";
import { Plus, MessageSquare, CheckSquare, Square, Users, Clock, Loader2, Trash2, Share2, X, FolderOpen } from "lucide-react";
import { meetingsApi, projectsApi, authApi, type Meeting, type Project } from "../../../lib/api";
import ExportDropdown from "../../../components/ui/ExportDropdown";
import { exportToCSV, exportToJSON, exportToPDF } from "../../../lib/exportUtils";

const TYPES = ["", "PLANNING","REVIEW","DEBUG","STRATEGY","STANDUP","RETROSPECTIVE"];
const TYPE_COLOR: Record<string, string> = {
  PLANNING:"#2563EB", REVIEW:"#7C3AED", DEBUG:"#DC2626",
  STRATEGY:"#D97706", STANDUP:"#059669", RETROSPECTIVE:"#0EA5E9",
};
const emptyForm = { title: "", date: "", duration: 30, type: "PLANNING", notes: "", attendees: "", projectId: "" };

export default function MeetingsPage() {
  const [meetings, setMeetings] = useState<Meeting[]>([]);
  const [projects, setProjects] = useState<Project[]>([]);
  const [total,    setTotal]    = useState(0);
  const [loading,  setLoading]  = useState(true);
  const [error,    setError]    = useState("");
  const [showForm, setShowForm] = useState(false);
  const [shareModal, setShareModal] = useState<string | null>(null);
  const [creating, setCreating] = useState(false);
  const [form,     setForm]     = useState(emptyForm);
  const [typeFilter, setTypeFilter] = useState("");
  const [projectFilter, setProjectFilter] = useState("");
  const [expanded,   setExpanded]   = useState<string | null>(null);

  const load = useCallback(async () => {
    setLoading(true);
    try {
      const res = await meetingsApi.list({ type: typeFilter, projectId: projectFilter });
      setMeetings(res.data); setTotal(res.meta?.total ?? res.data.length);
      const projRes = await projectsApi.list();
      setProjects(projRes.data);
    } catch (error) { setError(error instanceof Error ? error.message : "Failed to load meetings."); }
    finally { setLoading(false); }
  }, [typeFilter, projectFilter]);

  useEffect(() => { Promise.resolve().then(() => load()); }, [load]);

  async function create() {
    if (!form.title.trim() || !form.date) return;
    setCreating(true);
    try {
      const attendeeArr = form.attendees.split(",").map((a) => a.trim()).filter(Boolean);
      const toSend: Partial<Meeting> = {
        title: form.title,
        date: form.date,
        duration: form.duration,
        type: form.type,
        notes: form.notes,
        attendees: JSON.stringify(attendeeArr),
      };
      if (form.projectId) toSend.projectId = form.projectId;
      await meetingsApi.create(toSend);
      setShowForm(false); setForm(emptyForm); await load();
    } catch (error) { setError(error instanceof Error ? error.message : "Failed to create meeting."); }
    finally { setCreating(false); }
  }

  async function removeMeeting(id: string) {
    await meetingsApi.remove(id);
    setMeetings((prev) => prev.filter((m) => m.id !== id));
  }

  async function toggleItem(meetingId: string, itemId: string, isDone: boolean) {
    await meetingsApi.toggleItem(meetingId, itemId, !isDone);
    setMeetings((prev) => prev.map((m) =>
      m.id === meetingId
        ? { ...m, actionItems: m.actionItems.map((a) => a.id === itemId ? { ...a, isDone: !isDone } : a) }
        : m
    ));
  }

  function shareMeeting(m: Meeting) {
    setShareModal(m.id);
  }

  return (
    <div>
      <div style={{ display: "flex", justifyContent: "space-between", alignItems: "flex-start", marginBottom: 24 }}>
        <div>
          <h1 style={{ fontSize: 22, fontWeight: 800, color: "#0F172A", letterSpacing: "-0.03em" }}>Meeting Logs</h1>
          <p style={{ fontSize: 14, color: "#64748B", marginTop: 4 }}>{total} meeting{total !== 1 ? "s" : ""} recorded</p>
        </div>
        <div style={{ display: "flex", gap: 10 }}>
          <ExportDropdown onExport={(format) => {
            const cols = ["Title", "Date", "Duration (min)", "Type", "Attendees", "Notes"];
            const accs = ["title", "date", "duration", "type", "attendees", "notes"];
            if (format === "csv") exportToCSV(meetings, "meetings_export", cols, accs);
            if (format === "json") exportToJSON(meetings, "meetings_export");
            if (format === "pdf") exportToPDF(meetings, "meetings_export", "Meetings Export", cols, accs);
          }} />
          <button className="btn btn-primary" onClick={() => setShowForm(true)}><Plus size={15} /> Log Meeting</button>
        </div>
      </div>

      {/* Filter */}
      <div style={{ display: "flex", gap: 10, marginBottom: 20 }}>
        <select className="field" value={projectFilter} onChange={(e) => setProjectFilter(e.target.value)} style={{ width: 180, height: 36, padding: "0 12px" }}>
          <option value="">All Projects</option>
          {projects.map(p => <option key={p.id} value={p.id}>{p.name}</option>)}
        </select>
        <select className="field" value={typeFilter} onChange={(e) => setTypeFilter(e.target.value)} style={{ width: 140, height: 36, padding: "0 12px" }}>
          <option value="">All Types</option>
          {TYPES.filter(Boolean).map((t) => <option key={t} value={t}>{t}</option>)}
        </select>
      </div>

      {error && <div style={{ color: "#DC2626", fontSize: 13, marginBottom: 12 }}>{error}</div>}

      {/* Create Form */}
      {showForm && (
        <div className="card" style={{ padding: 20, marginBottom: 20 }}>
          <h3 style={{ fontSize: 15, fontWeight: 700, color: "#0F172A", marginBottom: 14 }}>Log New Meeting</h3>
          <div style={{ display: "grid", gridTemplateColumns: "1fr 1fr", gap: 12 }}>
            <input placeholder="Meeting title *" value={form.title} onChange={(e) => setForm({ ...form, title: e.target.value })} className="field" />
            <select value={form.projectId} onChange={(e) => setForm({ ...form, projectId: e.target.value })} className="field">
              <option value="">-- No Project --</option>
              {projects.map(p => <option key={p.id} value={p.id}>{p.name}</option>)}
            </select>
            <input type="datetime-local" value={form.date} onChange={(e) => setForm({ ...form, date: e.target.value })} className="field" />
            <div style={{ display: "grid", gridTemplateColumns: "1fr 1fr", gap: 8 }}>
              <input type="number" placeholder="Duration (mins)" value={form.duration} onChange={(e) => setForm({ ...form, duration: +e.target.value })} className="field" />
              <select value={form.type} onChange={(e) => setForm({ ...form, type: e.target.value })} className="field">
                {TYPES.filter(Boolean).map((t) => <option key={t}>{t}</option>)}
              </select>
            </div>
            <input placeholder="Attendees (comma separated)" value={form.attendees} onChange={(e) => setForm({ ...form, attendees: e.target.value })} className="field" style={{ gridColumn: "1/-1" }} />
            <textarea placeholder="Notes & decisions" value={form.notes} onChange={(e) => setForm({ ...form, notes: e.target.value })}
              rows={3} className="field" style={{ gridColumn: "1/-1", resize: "vertical" }} />
          </div>
          <div style={{ display: "flex", gap: 10, marginTop: 14 }}>
            <button className="btn btn-primary" onClick={create} disabled={creating}>
              {creating && <Loader2 size={13} className="spin" />} Save Meeting
            </button>
            <button className="btn btn-ghost" onClick={() => setShowForm(false)}>Cancel</button>
          </div>
        </div>
      )}

      {/* List */}
      {loading ? (
        <div style={{ display: "flex", justifyContent: "center", padding: 48 }}><Loader2 size={24} color="#059669" className="spin" /></div>
      ) : meetings.length === 0 ? (
        <div style={{ textAlign: "center", padding: "60px 20px" }}>
          <MessageSquare size={40} color="#CBD5E1" style={{ margin: "0 auto 12px" }} />
          <div style={{ fontWeight: 600, color: "#0F172A" }}>No meetings logged</div>
          <div style={{ fontSize: 13, color: "#94A3B8", marginTop: 4 }}>Start tracking your team meetings and decisions</div>
        </div>
      ) : (
        <div style={{ display: "flex", flexDirection: "column", gap: 14 }}>
          {meetings.map((m) => {
            const attendees  = safeParseJSON(m.attendees, []);
            const isExpanded = expanded === m.id;
            const doneCnt    = m.actionItems.filter((a) => a.isDone).length;
            return (
              <div key={m.id} className="card" style={{ padding: 20 }}>
                <div style={{ display: "flex", justifyContent: "space-between", alignItems: "flex-start", marginBottom: 12 }}>
                  <div>
                    <div style={{ display: "flex", gap: 8, alignItems: "center" }}>
                      <span style={{ fontWeight: 700, fontSize: 15, color: "#0F172A" }}>{m.title}</span>
                      <span style={{ fontSize: 11, fontWeight: 600, padding: "2px 8px", borderRadius: 99, background: `${TYPE_COLOR[m.type]}15`, color: TYPE_COLOR[m.type] ?? "#64748B" }}>{m.type}</span>
                    </div>
                    <div style={{ display: "flex", gap: 14, marginTop: 5, fontSize: 12, color: "#94A3B8" }}>
                      {m.project && <span style={{ display: "flex", alignItems: "center", gap: 4, color: "#2563EB", fontWeight: 600 }}><FolderOpen size={11} /> {m.project.name}</span>}
                      <span><Clock size={11} style={{ display: "inline" }} /> {new Date(m.date).toLocaleString()}</span>
                      <span>{m.duration}min</span>
                      {attendees.length > 0 && <span><Users size={11} style={{ display: "inline" }} /> {attendees.join(", ")}</span>}
                    </div>
                  </div>
                  <div style={{ display: "flex", gap: 6 }}>
                    <button onClick={() => setExpanded(isExpanded ? null : m.id)}
                      style={{ fontSize: 12, color: "#7C3AED", fontWeight: 600, background: "none", border: "none", cursor: "pointer", paddingRight: 8 }}>
                      {isExpanded ? "Collapse" : "View details"}
                    </button>
                    <button onClick={() => shareMeeting(m)} title="Share Meeting" style={{ background: "none", border: "none", cursor: "pointer", display: "flex", alignItems: "center" }}>
                      <Share2 size={13} color="#2563EB" />
                    </button>
                    <button onClick={() => removeMeeting(m.id)} title="Delete Meeting" style={{ background: "none", border: "none", cursor: "pointer", display: "flex", alignItems: "center" }}>
                      <Trash2 size={13} color="#CBD5E1" />
                    </button>
                  </div>
                </div>

                {isExpanded && (
                  <>
                    {m.notes && (
                      <div style={{ padding: "10px 12px", background: "#F8FAFC", borderRadius: 8, fontSize: 13, color: "#475569", marginBottom: 12, lineHeight: 1.6 }}>
                        {m.notes}
                      </div>
                    )}
                    {m.actionItems.length > 0 && (
                      <div>
                        <div style={{ fontSize: 12.5, fontWeight: 700, color: "#0F172A", marginBottom: 8 }}>
                          Action Items ({doneCnt}/{m.actionItems.length} done)
                        </div>
                        <div style={{ display: "flex", flexDirection: "column", gap: 6 }}>
                          {m.actionItems.map((a) => (
                            <div key={a.id} style={{ display: "flex", alignItems: "center", gap: 8, cursor: "pointer" }}
                              onClick={() => toggleItem(m.id, a.id, a.isDone)}>
                              {a.isDone
                                ? <CheckSquare size={15} color="#059669" />
                                : <Square size={15} color="#94A3B8" />}
                              <span style={{ fontSize: 13, color: a.isDone ? "#94A3B8" : "#0F172A", textDecoration: a.isDone ? "line-through" : "none" }}>
                                {a.text}
                              </span>
                              {a.owner && <span style={{ fontSize: 11, color: "#94A3B8", marginLeft: "auto" }}>{a.owner}</span>}
                            </div>
                          ))}
                        </div>
                      </div>
                    )}
                  </>
                )}
              </div>
            );
          })}
        </div>
      )}

      {shareModal && <ShareModal meetingId={shareModal} onClose={() => setShareModal(null)} />}

      <style>{`.spin{animation:spin .8s linear infinite}@keyframes spin{to{transform:rotate(360deg)}}.field{padding:9px 12px;border:1.5px solid #E2E8F0;border-radius:8px;font-size:13px;color:#0F172A;background:#F8FAFC;outline:none;width:100%;box-sizing:border-box}.input{padding:9px 12px;border:1.5px solid #E2E8F0;border-radius:8px;font-size:13px;color:#0F172A;background:#F8FAFC;outline:none;width:100%;box-sizing:border-box}.btn-primary{background:#2563EB;color:#fff;border:none;padding:10px 16px;border-radius:8px;font-weight:600;font-size:13px;cursor:pointer;display:flex;align-items:center;gap:6px}.btn-secondary{background:#F1F5F9;color:#475569;border:none;padding:10px 16px;border-radius:8px;font-weight:600;font-size:13px;cursor:pointer}`}</style>
    </div>
  );
}

type ShareUser = { id: string; name: string; email: string };
type MeetingShare = { id: string; userId: string; accessLevel: string; user?: ShareUser };

function ShareModal({ meetingId, onClose }: { meetingId: string; onClose: () => void }) {
  const [users, setUsers] = useState<ShareUser[]>([]);
  const [shares, setShares] = useState<MeetingShare[]>([]);
  const [selectedUser, setSelectedUser] = useState("");
  const [accessLevel, setAccessLevel] = useState("VIEWER");
  const [loading, setLoading] = useState(false);

  useEffect(() => {
    authApi.users().then((res) => setUsers(res.data));
    meetingsApi.getShares(meetingId).then((res) => setShares(res.data as unknown as MeetingShare[]));
  }, [meetingId]);

  async function handleShare(e: React.FormEvent) {
    e.preventDefault();
    if (!selectedUser) return;
    setLoading(true);
    try {
      const res = await meetingsApi.addShare(meetingId, selectedUser, accessLevel);
      setShares((prev) => {
        const exist = prev.findIndex((s) => s.userId === selectedUser);
        const newUser = users.find((u) => u.id === selectedUser);
        if (exist >= 0) {
          const next = [...prev];
          next[exist] = { ...next[exist], accessLevel };
          return next;
        }
        const added = { ...(res.data as Partial<MeetingShare>), user: newUser } as MeetingShare;
        return [...prev, added];
      });
      setSelectedUser("");
      setAccessLevel("VIEWER");
    } finally {
      setLoading(false);
    }
  }

  return (
    <div style={{ position: "fixed", top: 0, left: 0, right: 0, bottom: 0, background: "rgba(15,23,42,0.6)", zIndex: 999, display: "flex", alignItems: "center", justifyContent: "center", padding: 20 }}>
      <div className="card" style={{ width: "100%", maxWidth: 450, padding: 24, background: "#fff", borderRadius: 12 }}>
        <div style={{ display: "flex", justifyContent: "space-between", alignItems: "center", marginBottom: 20 }}>
          <h2 style={{ margin: 0, fontSize: 18, fontWeight: 700, color: "#0F172A" }}>Share Meeting Access</h2>
          <button onClick={onClose} style={{ background: "none", border: "none", cursor: "pointer" }}><X size={20} color="#64748B" /></button>
        </div>

        <form onSubmit={handleShare} style={{ display: "flex", gap: 12, marginBottom: 24 }}>
          <select value={selectedUser} onChange={(e) => setSelectedUser(e.target.value)} className="input" style={{ flex: 1 }} required>
            <option value="">Select a user...</option>
            {users.map((u) => (
              <option key={u.id} value={u.id}>{u.name} ({u.email})</option>
            ))}
          </select>
          <select value={accessLevel} onChange={(e) => setAccessLevel(e.target.value)} className="input" style={{ width: 120 }}>
            <option value="VIEWER">Viewer</option>
            <option value="EDITOR">Editor</option>
            <option value="FULL">Full</option>
          </select>
          <button type="submit" disabled={loading} className="btn-primary" style={{ padding: "10px 16px" }}>
            Share
          </button>
        </form>

        <div>
          <div style={{ fontSize: 12, fontWeight: 700, color: "#64748B", textTransform: "uppercase", marginBottom: 12 }}>Current Access</div>
          {shares.length === 0 ? (
            <div style={{ fontSize: 13, color: "#94A3B8" }}>Not shared with anyone yet.</div>
          ) : (
            <div style={{ display: "flex", flexDirection: "column", gap: 12 }}>
              {shares.map((s) => (
                <div key={s.id} style={{ display: "flex", justifyContent: "space-between", alignItems: "center", padding: 12, border: "1px solid #E2E8F0", borderRadius: 8 }}>
                  <div>
                    <div style={{ fontSize: 14, fontWeight: 600, color: "#0F172A" }}>{s.user?.name}</div>
                    <div style={{ fontSize: 12, color: "#64748B" }}>{s.user?.email}</div>
                  </div>
                  <span style={{ fontSize: 11, fontWeight: 600, padding: "4px 10px", borderRadius: 99, background: s.accessLevel === "FULL" ? "#FEE2E2" : s.accessLevel === "EDITOR" ? "#FEF3C7" : "#F1F5F9", color: s.accessLevel === "FULL" ? "#991B1B" : s.accessLevel === "EDITOR" ? "#92400E" : "#475569" }}>
                    {s.accessLevel}
                  </span>
                </div>
              ))}
            </div>
          )}
        </div>
      </div>
    </div>
  );
}

function safeParseJSON(val: string, fallback: unknown) {
  try { return JSON.parse(val); } catch { return fallback; }
}
