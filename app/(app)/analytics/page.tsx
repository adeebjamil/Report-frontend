"use client";

import { useEffect, useState } from "react";
import { Loader2 } from "lucide-react";
import { analyticsApi, type AnalyticsSummary, type ActivityDay, type AiUsageMonth, type StatusCount } from "../../../lib/api";

function KpiCard({ label, value, sub, color }: { label: string; value: string | number; sub?: string; color: string }) {
  return (
    <div className="card" style={{ padding: 20 }}>
      <div style={{ fontSize: 26, fontWeight: 800, color: "var(--color-text-primary)", letterSpacing: "-0.04em" }}>{value}</div>
      <div style={{ fontWeight: 600, fontSize: 13, color: "var(--color-text-primary)", marginTop: 2 }}>{label}</div>
      {sub && <div style={{ fontSize: 11.5, color: "var(--color-text-muted)", marginTop: 3 }}>{sub}</div>}
      <div style={{ height: 3, background: color, borderRadius: 99, marginTop: 10, opacity: 0.6 }} />
    </div>
  );
}

// Simple bar chart using divs
function BarChart({ data, valueKey, labelKey, color = "#2563EB" }: {
  data: Array<Record<string, number | string | undefined>>; valueKey: string; labelKey: string; color?: string;
}) {
  if (!data.length) return <div style={{ color: "var(--color-text-muted)", fontSize: 13, padding: 20 }}>No data yet</div>;
  const max = Math.max(...data.map((d) => Number(d[valueKey] ?? 0)), 1);
  return (
    <div style={{ display: "flex", alignItems: "flex-end", gap: 8, height: 120, paddingBottom: 24, position: "relative" }}>
      {data.map((d, i) => (
        <div key={i} style={{ flex: 1, display: "flex", flexDirection: "column", alignItems: "center", gap: 4, height: "100%" }}>
          <div style={{ flex: 1, display: "flex", alignItems: "flex-end", width: "100%" }}>
            <div style={{
              width: "100%", background: color, borderRadius: "4px 4px 0 0",
              height: `${(Number(d[valueKey] ?? 0) / max) * 100}%`, minHeight: Number(d[valueKey] ?? 0) ? 4 : 0,
              opacity: 0.85, transition: "height 0.4s",
            }} />
          </div>
          <div style={{ fontSize: 10, color: "var(--color-text-muted)", position: "absolute", bottom: 0, textAlign: "center" }}>{d[labelKey]}</div>
        </div>
      ))}
    </div>
  );
}

export default function AnalyticsPage() {
  const [summary,  setSummary]  = useState<AnalyticsSummary | null>(null);
  const [activity, setActivity] = useState<ActivityDay[]>([]);
  const [aiUsage,  setAiUsage]  = useState<AiUsageMonth[]>([]);
  const [projectDist, setProjectDist] = useState<StatusCount[]>([]);
  const [deployDist,  setDeployDist]  = useState<StatusCount[]>([]);
  const [loading,  setLoading]  = useState(true);
  const [days,     setDays]     = useState(7);

  useEffect(() => {
    async function load() {
      setLoading(true);
      try {
        const [s, a, ai, pd, dd] = await Promise.all([
          analyticsApi.summary(),
          analyticsApi.activity(days),
          analyticsApi.aiUsage(5),
          analyticsApi.projects(),
          analyticsApi.deployments(),
        ]);
        setSummary(s.data); setActivity(a.data); setAiUsage(ai.data);
        setProjectDist(pd.data); setDeployDist(dd.data);
      } catch { /* ignore */ }
      finally { setLoading(false); }
    }
    load();
  }, [days]);

  if (loading) return (
    <div style={{ display: "flex", alignItems: "center", justifyContent: "center", height: 300 }}>
      <Loader2 size={28} color="var(--color-primary)" className="spin" />
      <style>{`.spin{animation:spin .8s linear infinite}@keyframes spin{to{transform:rotate(360deg)}}`}</style>
    </div>
  );

  // Aggregate activity by day total
  const activityBars = activity.map((d) => ({
    date:  d.date.slice(5),
    total: (d.deploy ?? 0) + (d.prompt_saved ?? 0) + (d.meeting_logged ?? 0) + (d.project_created ?? 0),
  }));

  // AI usage total per month
  const aiUsageBars = aiUsage.map((m) => {
    const { month, ...rest } = m;
    const total = Object.values(rest).reduce((s, v) => s + (v ?? 0), 0);
    return { month, total };
  });

  return (
    <div>
      <div style={{ display: "flex", justifyContent: "space-between", alignItems: "flex-start", marginBottom: 24 }}>
        <div>
          <h1 style={{ fontSize: 22, fontWeight: 800, color: "var(--color-text-primary)", letterSpacing: "-0.03em" }}>Analytics</h1>
          <p style={{ fontSize: 14, color: "var(--color-text-muted)", marginTop: 4 }}>Engineering intelligence insights</p>
        </div>
        <div style={{ display: "flex", gap: 8 }}>
          {[7, 14, 30].map((d) => (
            <button key={d} onClick={() => setDays(d)}
              style={{ padding: "6px 14px", borderRadius: 8, border: "1.5px solid var(--color-border)", cursor: "pointer", fontSize: 12.5, fontWeight: days === d ? 700 : 500, background: days === d ? "var(--color-primary)" : "var(--color-surface)", color: days === d ? "#FFFFFF" : "var(--color-text-muted)" }}>
              {d}d
            </button>
          ))}
        </div>
      </div>

      {/* KPI Row */}
      {summary && (
        <div style={{ display: "grid", gridTemplateColumns: "repeat(auto-fill, minmax(160px, 1fr))", gap: 14, marginBottom: 24 }}>
          <KpiCard label="Projects"    value={summary.totalProjects}    sub={`${summary.activeProjects} active`}        color="var(--color-primary)" />
          <KpiCard label="Prompts"     value={summary.totalPrompts}     sub="in memory bank"                            color="var(--chart-2)" />
          <KpiCard label="Meetings"    value={summary.totalMeetings}    sub="sessions logged"                           color="#059669" />
          <KpiCard label="Deployments" value={summary.totalDeployments} sub={`${summary.deploySuccessRate}% success`}   color="#D97706" />
          <KpiCard label="Open Bugs"   value={summary.openBugs}         sub={`${summary.bugResolutionRate}% resolved`}  color="#DC2626" />
        </div>
      )}

      <div style={{ display: "grid", gridTemplateColumns: "1fr 1fr", gap: 20, marginBottom: 20 }}>
        {/* Activity Timeseries */}
        <div className="card" style={{ padding: 20 }}>
          <h2 style={{ fontSize: 14, fontWeight: 700, color: "var(--color-text-primary)", marginBottom: 16 }}>Activity — last {days} days</h2>
          <BarChart data={activityBars} valueKey="total" labelKey="date" color="var(--color-primary)" />
        </div>

        {/* AI Usage */}
        <div className="card" style={{ padding: 20 }}>
          <h2 style={{ fontSize: 14, fontWeight: 700, color: "var(--color-text-primary)", marginBottom: 16 }}>AI Prompt Usage — 5 months</h2>
          <BarChart data={aiUsageBars} valueKey="total" labelKey="month" color="var(--chart-2)" />
        </div>
      </div>

      <div style={{ display: "grid", gridTemplateColumns: "1fr 1fr", gap: 20 }}>
        {/* Project distribution */}
        <div className="card" style={{ padding: 20 }}>
          <h2 style={{ fontSize: 14, fontWeight: 700, color: "var(--color-text-primary)", marginBottom: 16 }}>Projects by Status</h2>
          {projectDist.length === 0
            ? <div style={{ color: "var(--color-text-muted)", fontSize: 13 }}>No project data yet</div>
            : projectDist.map((s) => (
              <div key={s.status} style={{ display: "flex", justifyContent: "space-between", alignItems: "center", padding: "8px 0", borderBottom: "1px solid var(--color-muted)" }}>
                <span style={{ fontSize: 13, color: "var(--color-text-primary)" }}>{s.status}</span>
                <span style={{ fontSize: 13, fontWeight: 700, color: "var(--color-text-primary)" }}>{s.count}</span>
              </div>
            ))}
        </div>

        {/* Deployment distribution */}
        <div className="card" style={{ padding: 20 }}>
          <h2 style={{ fontSize: 14, fontWeight: 700, color: "var(--color-text-primary)", marginBottom: 16 }}>Deployments by Status</h2>
          {deployDist.length === 0
            ? <div style={{ color: "var(--color-text-muted)", fontSize: 13 }}>No deployment data yet</div>
            : deployDist.map((s) => (
              <div key={s.status} style={{ display: "flex", justifyContent: "space-between", alignItems: "center", padding: "8px 0", borderBottom: "1px solid var(--color-muted)" }}>
                <span style={{ fontSize: 13, color: "var(--color-text-primary)" }}>{s.status}</span>
                <span style={{ fontSize: 13, fontWeight: 700, color: "var(--color-text-primary)" }}>{s.count}</span>
              </div>
            ))}
        </div>
      </div>
      <style>{`.spin{animation:spin .8s linear infinite}@keyframes spin{to{transform:rotate(360deg)}}`}</style>
    </div>
  );
}
