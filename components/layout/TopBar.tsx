"use client";

import { Search, Plus, Command } from "lucide-react";

interface TopBarProps { title: string; subtitle?: string; }

export default function TopBar({ title, subtitle }: TopBarProps) {
  return (
    <header style={{
      height: 60, display: "flex", alignItems: "center",
      justifyContent: "space-between", padding: "0 28px",
      borderBottom: "1px solid var(--color-border)",
      background: "var(--color-surface)",
      flexShrink: 0, gap: 16,
      boxShadow: "0 1px 3px rgba(49,46,129,0.06)",
    }}>
      {/* Title */}
      <div style={{ minWidth: 0 }}>
        <h1 style={{ fontSize: 16, fontWeight: 700, color: "var(--color-text-primary)", letterSpacing: "-0.02em", whiteSpace: "nowrap", overflow: "hidden", textOverflow: "ellipsis" }}>
          {title}
        </h1>
        {subtitle && <p style={{ fontSize: 11.5, color: "var(--color-text-muted)", marginTop: -1 }}>{subtitle}</p>}
      </div>

      {/* Search */}
      <div style={{ flex: 1, maxWidth: 400 }}>
        <div
          style={{
            display: "flex", alignItems: "center", gap: 8,
            background: "var(--color-muted)",
            border: "1px solid var(--color-border)",
            borderRadius: "var(--radius-md)", padding: "7px 12px", cursor: "pointer",
            transition: "border-color var(--transition-fast), box-shadow var(--transition-fast)",
          }}
          onMouseEnter={e => {
            (e.currentTarget as HTMLDivElement).style.borderColor = "var(--color-ring)";
            (e.currentTarget as HTMLDivElement).style.boxShadow = "0 0 0 3px rgba(139,92,246,0.12)";
          }}
          onMouseLeave={e => {
            (e.currentTarget as HTMLDivElement).style.borderColor = "var(--color-border)";
            (e.currentTarget as HTMLDivElement).style.boxShadow = "none";
          }}
        >
          <Search size={13} color="var(--color-text-muted)" />
          <span style={{ fontSize: 13, color: "var(--color-text-muted)", flex: 1 }}>Search projects, prompts, meetings...</span>
          <div style={{
            display: "flex", alignItems: "center", gap: 2,
            background: "var(--color-accent)", border: "1px solid var(--color-border)",
            borderRadius: 4, padding: "1px 6px",
          }}>
            <Command size={9} color="var(--color-text-muted)" />
            <span style={{ fontSize: 10, color: "var(--color-text-muted)" }}>K</span>
          </div>
        </div>
      </div>

      {/* Actions */}
      <div style={{ display: "flex", alignItems: "center", gap: 8, flexShrink: 0 }}>
        <button className="btn btn-primary btn-sm"><Plus size={13} /> New Project</button>
      </div>
    </header>
  );
}
