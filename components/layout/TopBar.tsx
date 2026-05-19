"use client";

import { Bell, Search, Plus, Command } from "lucide-react";

interface TopBarProps { title: string; subtitle?: string; }

export default function TopBar({ title, subtitle }: TopBarProps) {
  return (
    <header style={{
      height: 60, display: "flex", alignItems: "center",
      justifyContent: "space-between", padding: "0 28px",
      borderBottom: "1px solid #E2E8F0",
      background: "#FFFFFF",
      flexShrink: 0, gap: 16,
      boxShadow: "0 1px 3px rgba(15,23,42,0.06)",
    }}>
      {/* Title */}
      <div style={{ minWidth: 0 }}>
        <h1 style={{ fontSize: 16, fontWeight: 700, color: "#0F172A", letterSpacing: "-0.02em", whiteSpace: "nowrap", overflow: "hidden", textOverflow: "ellipsis" }}>
          {title}
        </h1>
        {subtitle && <p style={{ fontSize: 11.5, color: "#94A3B8", marginTop: -1 }}>{subtitle}</p>}
      </div>

      {/* Search */}
      <div style={{ flex: 1, maxWidth: 400 }}>
        <div
          style={{
            display: "flex", alignItems: "center", gap: 8,
            background: "#F8FAFC",
            border: "1px solid #E2E8F0",
            borderRadius: "var(--radius-md)", padding: "7px 12px", cursor: "pointer",
            transition: "border-color var(--transition-fast), box-shadow var(--transition-fast)",
          }}
          onMouseEnter={e => {
            (e.currentTarget as HTMLDivElement).style.borderColor = "#93C5FD";
            (e.currentTarget as HTMLDivElement).style.boxShadow = "0 0 0 3px rgba(37,99,235,0.08)";
          }}
          onMouseLeave={e => {
            (e.currentTarget as HTMLDivElement).style.borderColor = "#E2E8F0";
            (e.currentTarget as HTMLDivElement).style.boxShadow = "none";
          }}
        >
          <Search size={13} color="#94A3B8" />
          <span style={{ fontSize: 13, color: "#94A3B8", flex: 1 }}>Search projects, prompts, meetings...</span>
          <div style={{
            display: "flex", alignItems: "center", gap: 2,
            background: "#F1F5F9", border: "1px solid #E2E8F0",
            borderRadius: 4, padding: "1px 6px",
          }}>
            <Command size={9} color="#94A3B8" />
            <span style={{ fontSize: 10, color: "#94A3B8" }}>K</span>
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
