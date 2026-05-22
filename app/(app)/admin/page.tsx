"use client";

import { useEffect, useState } from "react";
import { ShieldCheck, Users, FolderKanban, BrainCircuit, GitCommit, BookMarked, ClipboardList, Loader2, AlertCircle, ToggleLeft, ToggleRight } from "lucide-react";
import { adminApi, User } from "../../../lib/api";
import { useAuth } from "../../../lib/auth-store";
import Avatar from "../../../components/ui/Avatar";
import { useRouter } from "next/navigation";

interface Stats { totalUsers:number; totalProjects:number; totalPrompts:number; totalMeetings:number; totalDeployments:number; totalUpdateEntries:number; totalVersions:number; totalReferences:number; }
type AdminUser = User & { isActive?: boolean };

export default function AdminPage() {
  const { user } = useAuth();
  const router = useRouter();

  const [users,   setUsers]   = useState<AdminUser[]>([]);
  const [stats,   setStats]   = useState<Stats|null>(null);
  const [loading, setLoading] = useState(true);
  const [error,   setError]   = useState("");
  const [tab,     setTab]     = useState<"stats"|"users">("stats");

  useEffect(() => {
    if (user) {
      if (user.role !== "ADMIN") {
        router.replace("/dashboard");
      } else {
        void (async () => {
          try {
            setLoading(true);
            setError("");
            const [uRes, sRes] = await Promise.all([
              adminApi.users(),
              adminApi.stats(),
            ]);
            setUsers((uRes.data ?? []) as AdminUser[]);
            setStats(sRes.data ?? null);
          } catch (error) {
            setError(error instanceof Error ? error.message : "Failed to load admin data.");
          } finally {
            setLoading(false);
          }
        })();
      }
    }
  }, [user, router]);

  if (!user || user.role !== "ADMIN") {
    return null;
  }

  const statCards = stats ? [
    { label:"Users",             val:stats.totalUsers,        icon:<Users size={18}/>,        color:"#2563EB" },
    { label:"Projects",          val:stats.totalProjects,     icon:<FolderKanban size={18}/>, color:"#7C3AED" },
    { label:"AI Prompts",        val:stats.totalPrompts,      icon:<BrainCircuit size={18}/>, color:"#F59E0B" },
    { label:"Engineering Logs",  val:stats.totalUpdateEntries,icon:<ClipboardList size={18}/>,color:"#10B981" },
    { label:"Versions",          val:stats.totalVersions,     icon:<GitCommit size={18}/>,    color:"#8B5CF6" },
    { label:"References",        val:stats.totalReferences,   icon:<BookMarked size={18}/>,   color:"#F97316" },
    { label:"Meetings",          val:stats.totalMeetings,     icon:<Users size={18}/>,        color:"#06B6D4" },
    { label:"Deployments",       val:stats.totalDeployments,  icon:<ShieldCheck size={18}/>,  color:"#EF4444" },
  ] : [];

  return (
    <div style={{ padding:"28px 32px", maxWidth:1100, margin:"0 auto" }}>
      <div style={{ marginBottom:28 }}>
        <h1 style={{ fontSize:22, fontWeight:800, color:"#0F172A", letterSpacing:"-0.03em", display:"flex", alignItems:"center", gap:8 }}>
          <ShieldCheck size={22} color="#2563EB"/> Admin Panel
        </h1>
        <p style={{ fontSize:13, color:"#64748B", marginTop:4 }}>Platform-wide statistics, user management, and system health.</p>
      </div>

      {/* Tabs */}
      <div style={{ display:"flex", gap:4, marginBottom:24, background:"#F1F5F9", padding:4, borderRadius:10, width:"fit-content" }}>
        {(["stats","users"] as const).map(t=>(
          <button key={t} onClick={()=>setTab(t)}
            style={{ padding:"7px 20px", borderRadius:8, border:"none", background:tab===t?"#fff":"transparent", color:tab===t?"#0F172A":"#64748B", fontSize:13, fontWeight:600, cursor:"pointer", boxShadow:tab===t?"0 1px 3px rgba(0,0,0,0.08)":"none", transition:"all 0.15s", textTransform:"capitalize" }}>
            {t}
          </button>
        ))}
      </div>

      {error && <div style={errBox}><AlertCircle size={14}/> {error}</div>}
      {loading && <div style={{ textAlign:"center", padding:60 }}><Loader2 size={24} color="#94A3B8" style={{ animation:"spin 0.8s linear infinite" }}/></div>}

      {/* Stats Tab */}
      {!loading && tab==="stats" && (
        <>
          <div style={{ display:"grid", gridTemplateColumns:"repeat(auto-fill,minmax(200px,1fr))", gap:14, marginBottom:28 }}>
            {statCards.map(s=>(
              <div key={s.label} style={{ background:"#fff", border:"1px solid #E2E8F0", borderRadius:12, padding:"20px 20px 18px", display:"flex", flexDirection:"column", gap:10 }}>
                <div style={{ display:"flex", justifyContent:"space-between", alignItems:"flex-start" }}>
                  <div style={{ width:38, height:38, borderRadius:10, background:`${s.color}15`, display:"flex", alignItems:"center", justifyContent:"center", color:s.color }}>
                    {s.icon}
                  </div>
                </div>
                <div>
                  <div style={{ fontSize:28, fontWeight:800, color:"#0F172A", letterSpacing:"-0.03em" }}>{s.val}</div>
                  <div style={{ fontSize:13, color:"#64748B", marginTop:2 }}>{s.label}</div>
                </div>
              </div>
            ))}
          </div>
        </>
      )}

      {/* Users Tab */}
      {!loading && tab==="users" && (
        <div style={{ background:"#fff", border:"1px solid #E2E8F0", borderRadius:12, overflow:"hidden" }}>
          <div style={{ padding:"12px 18px", background:"#F8FAFC", borderBottom:"1px solid #E2E8F0", display:"grid", gridTemplateColumns:"1fr 200px 120px 140px 100px", gap:12, fontSize:11, fontWeight:700, color:"#94A3B8", textTransform:"uppercase", letterSpacing:"0.05em" }}>
            <span>User</span><span>Email</span><span>Role</span><span>Last Login</span><span>Status</span>
          </div>
          {users.map((u,i)=>(
            <div key={u.id} style={{ display:"grid", gridTemplateColumns:"1fr 200px 120px 140px 100px", gap:12, padding:"14px 18px", borderBottom:"1px solid #F1F5F9", background:i%2===0?"#fff":"#FAFAFA", alignItems:"center" }}>
              <div style={{ display:"flex", alignItems:"center", gap:10 }}>
                <Avatar name={u.name} role={u.role} size={32} />
                <span style={{ fontSize:13, fontWeight:600, color:"#0F172A" }}>{u.name}</span>
              </div>
              <span style={{ fontSize:12.5, color:"#64748B", overflow:"hidden", textOverflow:"ellipsis", whiteSpace:"nowrap" }}>{u.email}</span>
              <span>
                <span style={{ fontSize:11, fontWeight:600, padding:"2px 10px", borderRadius:99,
                  color:      u.role==="ADMIN"?"#D97706":u.role==="ENGINEER"?"#2563EB":"#64748B",
                  background: u.role==="ADMIN"?"#FEF3C7":u.role==="ENGINEER"?"#DBEAFE":"#F1F5F9" }}>
                  {u.role}
                </span>
              </span>
              <span style={{ fontSize:12, color:"#94A3B8" }}>{u.lastLoginAt ? new Date(u.lastLoginAt).toLocaleDateString() : "Never"}</span>
              <span style={{ display:"flex", alignItems:"center", gap:5, fontSize:12, color:u.isActive?"#10B981":"#EF4444", fontWeight:600 }}>
                {u.isActive ? <ToggleRight size={16}/> : <ToggleLeft size={16}/>}
                {u.isActive ? "Active":"Inactive"}
              </span>
            </div>
          ))}
          {users.length===0 && <div style={{ padding:40, textAlign:"center", color:"#94A3B8" }}>No users found.</div>}
        </div>
      )}
      <style>{`@keyframes spin{to{transform:rotate(360deg)}}`}</style>
    </div>
  );
}
const errBox: React.CSSProperties = { padding:14, background:"#FEF2F2", border:"1px solid #FECACA", borderRadius:10, color:"#DC2626", fontSize:13, marginBottom:16, display:"flex", alignItems:"center", gap:6 };
