import { useState, useRef, useEffect } from "react";
import { Download, FileJson, FileText, FileDown } from "lucide-react";

interface ExportDropdownProps {
  onExport: (format: "json" | "csv" | "pdf") => void;
  label?: string;
}

export default function ExportDropdown({ onExport, label = "Export" }: ExportDropdownProps) {
  const [open, setOpen] = useState(false);
  const ref = useRef<HTMLDivElement>(null);

  useEffect(() => {
    function handleClickOutside(e: MouseEvent) {
      if (ref.current && !ref.current.contains(e.target as Node)) {
        setOpen(false);
      }
    }
    document.addEventListener("mousedown", handleClickOutside);
    return () => document.removeEventListener("mousedown", handleClickOutside);
  }, []);

  return (
    <div style={{ position: "relative" }} ref={ref}>
      <button 
        onClick={() => setOpen(!open)}
        style={{
          display: "flex", alignItems: "center", gap: 6,
          padding: "8px 14px", borderRadius: 8,
          border: "1.5px solid var(--color-border)", background: "var(--color-surface)",
          color: "var(--color-text-primary)", fontSize: 13, fontWeight: 600,
          cursor: "pointer", transition: "all 0.15s",
          boxShadow: "0 1px 2px rgba(0,0,0,0.05)",
        }}
      >
        <Download size={14} color="var(--color-text-muted)" /> {label}
      </button>

      {open && (
        <div style={{
          position: "absolute", top: "100%", right: 0, marginTop: 6,
          background: "var(--color-surface)", border: "1px solid var(--color-border)", borderRadius: 10,
          boxShadow: "0 4px 12px rgba(0,0,0,0.08)", width: 140, zIndex: 50,
          padding: 6, display: "flex", flexDirection: "column", gap: 2,
        }}>
          <button onClick={() => { onExport("csv"); setOpen(false); }} style={itemStyle}>
            <FileText size={14} color="#10B981" /> CSV
          </button>
          <button onClick={() => { onExport("json"); setOpen(false); }} style={itemStyle}>
            <FileJson size={14} color="#F59E0B" /> JSON
          </button>
          <button onClick={() => { onExport("pdf"); setOpen(false); }} style={itemStyle}>
            <FileDown size={14} color="#EF4444" /> PDF
          </button>
        </div>
      )}
    </div>
  );
}

const itemStyle = {
  display: "flex", alignItems: "center", gap: 8,
  padding: "8px 10px", borderRadius: 6, border: "none",
  background: "transparent", color: "var(--color-text-primary)", fontSize: 13,
  fontWeight: 500, cursor: "pointer", textAlign: "left" as const,
  width: "100%",
};
