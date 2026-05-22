"use client";

import { useEffect, useState } from "react";
import { GitBranch, Layers, Database, Server, Monitor, ArrowRight, Cpu, Loader2, Edit2, Plus, Trash2, X, Check, Download } from "lucide-react";
import { projectsApi, type Project } from "../../../lib/api";
import jsPDF from "jspdf";
import autoTable from "jspdf-autotable";

interface NodeData {
  id: string;
  label: string;
  tech: string;
  color: string;
  icon: React.ReactNode;
  desc: string;
}

type StackValue = string | string[] | null | undefined;

function parseStack(value: StackValue): string[] {
  if (Array.isArray(value)) return value.map((item) => String(item).trim()).filter(Boolean);
  if (typeof value !== "string" || !value.trim()) return [];
  try {
    const parsed = JSON.parse(value);
    if (Array.isArray(parsed)) return parsed.map((item) => String(item).trim()).filter(Boolean);
  } catch {
    // fall through to comma-separated parsing
  }
  return value.split(",").map((item) => item.trim()).filter(Boolean);
}

export default function ArchitecturePage() {
  const [projects, setProjects] = useState<Project[]>([]);
  const [selectedProjectId, setSelectedProjectId] = useState<string>("");
  const [loading, setLoading] = useState<boolean>(true);
  const [error, setError] = useState<string>("");

  // Modal & Editor States
  const [isEditModalOpen, setIsEditModalOpen] = useState<boolean>(false);
  const [feInput, setFeInput] = useState<string>("");
  const [beInput, setBeInput] = useState<string>("");
  const [dbInput, setDbInput] = useState<string>("");
  const [customServices, setCustomServices] = useState<string[]>([]);
  const [newCustomService, setNewCustomService] = useState<string>("");
  const [saving, setSaving] = useState<boolean>(false);
  const [isDownloadOpen, setIsDownloadOpen] = useState<boolean>(false);

  useEffect(() => {
    void (async () => {
      try {
        const res = await projectsApi.list();
        setProjects(res.data);
        if (res.data.length > 0) {
          setSelectedProjectId(res.data[0].id);
        }
      } catch {
        setError("Failed to load projects.");
      } finally {
        setLoading(false);
      }
    })();
  }, []);

  const selectedProject = projects.find(p => p.id === selectedProjectId);

  // Sync editor fields when project changes (update asynchronously to avoid cascading renders)
  useEffect(() => {
    if (!selectedProject) return;
    const currentStack = parseStack(selectedProject.stack);
    void (async () => {
      setFeInput(currentStack[0] || "");
      setBeInput(currentStack[1] || "");
      setDbInput(currentStack[2] || "");
      setCustomServices(currentStack.slice(3));
    })();
  }, [selectedProject]);

  // Parse project stack dynamically
  const stackList = selectedProject ? parseStack(selectedProject.stack) : [];

  // Map stack elements into dynamic nodes & flows
  const nodes: NodeData[] = [];
  const flows: { from: string; to: string; label: string }[] = [];

  if (stackList.length > 0) {
    // 1st item: Frontend
    const feTech = stackList[0] || "Client View";
    nodes.push({
      id: "frontend",
      label: "Frontend UI Layer",
      tech: feTech,
      color: "#7C3AED",
      icon: <Monitor size={20} />,
      desc: `Main user interface layer built with ${feTech} for state management, fast rendering, and dynamic user operations.`
    });

    // 2nd item: Backend
    const beTech = stackList[1] || "API Controller";
    nodes.push({
      id: "backend",
      label: "Backend API Layer",
      tech: beTech,
      color: "#F97316",
      icon: <Server size={20} />,
      desc: `Business logic controller built using ${beTech}. Manages RESTful/GraphQL endpoints, security, and DB integration.`
    });

    // Generate fe -> be flow
    flows.push({ from: feTech, to: beTech, label: "Client HTTP Requests / WebSockets" });

    // 3rd item: Database
    if (stackList.length > 2) {
      const dbTech = stackList[2] || "Storage Schema";
      nodes.push({
        id: "database",
        label: "Database Model",
        tech: dbTech,
        color: "#10B981",
        icon: <Database size={20} />,
        desc: `Persistent data layer powered by ${dbTech}. Scaled to maintain high availability and normalized relation safety.`
      });
      // be -> db flow
      flows.push({ from: beTech, to: dbTech, label: "ORM / Native Database Queries" });
    }

    // Dynamic 4th+ items as Custom Subservices / Auxiliary Components
    for (let i = 3; i < stackList.length; i++) {
      const tech = stackList[i];
      nodes.push({
        id: `service-${i}`,
        label: `Auxiliary Service`,
        tech: tech,
        color: "#2563EB",
        icon: <Cpu size={20} />,
        desc: `Custom auxiliary component "${tech}" integrated to handle dedicated background workers, cache storage, or microservice tools.`
      });
      // Connect backend to this service
      flows.push({ from: beTech, to: tech, label: "Integration Interface / API Calls" });
    }

    // Always include a security layer as standard design practice
    nodes.push({
      id: "auth",
      label: "Security & Auth Layer",
      tech: "JWT / Bearer Token Security",
      color: "#475569",
      icon: <Cpu size={20} />,
      desc: "Handles identity management, permission scopes, and encryption for secure route access control."
    });
    flows.push({ from: "Security & Auth Layer", to: beTech, label: "Token-based Authentication" });
  }

  // Handle adding custom service in editor
  const handleAddCustomService = () => {
    if (newCustomService.trim()) {
      setCustomServices(prev => [...prev, newCustomService.trim()]);
      setNewCustomService("");
    }
  };

  // Handle removing custom service from editor
  const handleRemoveCustomService = (index: number) => {
    setCustomServices(prev => prev.filter((_, i) => i !== index));
  };

  // Handle saving the full custom architecture stack to the backend
  const handleSaveArchitecture = async () => {
    if (!selectedProject) return;
    setSaving(true);
    try {
      const updatedStack = [
        feInput.trim() || "Client View",
        beInput.trim() || "API Controller",
        dbInput.trim() || "Storage Schema",
        ...customServices.map(s => s.trim()).filter(Boolean)
      ];

      await projectsApi.update(selectedProject.id, {
        stack: JSON.stringify(updatedStack)
      });

      // Update the projects list locally to trigger immediate recalculation and UI re-render
      setProjects(prev => prev.map(p => p.id === selectedProject.id ? { ...p, stack: JSON.stringify(updatedStack) } : p));
      setIsEditModalOpen(false);
    } catch (error) {
      alert(error instanceof Error ? error.message : "Failed to save architecture design.");
    } finally {
      setSaving(false);
    }
  };

  // Export Handlers
  const exportJSON = () => {
    if (!selectedProject) return;
    const data = {
      project: {
        name: selectedProject.name,
        description: selectedProject.description,
        status: selectedProject.status,
      },
      blueprint: stackList,
      components: nodes.map(n => ({ id: n.id, label: n.label, tech: n.tech, description: n.desc })),
      connections: flows.map(f => ({ from: f.from, to: f.to, dataFlow: f.label }))
    };
    const json = JSON.stringify(data, null, 2);
    const blob = new Blob([json], { type: "application/json" });
    const url = URL.createObjectURL(blob);
    const a = document.createElement("a");
    a.href = url;
    a.download = `${selectedProject.name.replace(/\s+/g, "_")}_architecture.json`;
    a.click();
    URL.revokeObjectURL(url);
  };

  const exportMarkdown = () => {
    if (!selectedProject) return;
    let md = `# System Architecture: ${selectedProject.name}\n\n`;
    md += `## Overview\n`;
    md += `**Description:** ${selectedProject.description || "No description provided."}\n`;
    md += `**Project Status:** ${selectedProject.status}\n\n`;
    
    md += `## Technology Stack Blueprint\n`;
    stackList.forEach((tech, idx) => {
      const layer = idx === 0 ? "Frontend UI / Mobile" : idx === 1 ? "Backend Services" : idx === 2 ? "Database / Storage" : `Custom Auxiliary Service ${idx - 2}`;
      md += `- **${layer}:** ${tech}\n`;
    });
    md += `\n`;
    
    md += `## System Architecture Components\n\n`;
    nodes.forEach(n => {
      md += `### 🔲 ${n.label} (${n.tech})\n`;
      md += `${n.desc}\n\n`;
    });
    
    md += `## Component Interconnections & Data Flows\n\n`;
    md += `| Source Component | Integration Protocol / Flow Description | Target Component |\n`;
    md += `| :--- | :--- | :--- |\n`;
    flows.forEach(f => {
      md += `| **${f.from}** | ${f.label} | **${f.to}** |\n`;
    });
    md += `\n`;
    
    md += `*Generated automatically by System Design Canvas on ${new Date().toLocaleDateString()}*\n`;
    
    const blob = new Blob([md], { type: "text/markdown;charset=utf-8;" });
    const url = URL.createObjectURL(blob);
    const a = document.createElement("a");
    a.href = url;
    a.download = `${selectedProject.name.replace(/\s+/g, "_")}_architecture.md`;
    a.click();
    URL.revokeObjectURL(url);
  };

  const exportPDF = () => {
    if (!selectedProject) return;
    const doc = new jsPDF();
    let y = 15;

    // Header Title
    doc.setFontSize(20);
    doc.setTextColor(37, 99, 235); // Sleek Blue
    doc.setFont("helvetica", "bold");
    doc.text(`${selectedProject.name} - System Architecture`, 14, y);
    
    y += 8;
    doc.setFontSize(9);
    doc.setTextColor(100, 116, 139);
    doc.setFont("helvetica", "normal");
    doc.text(`Architecture Blueprint Dossier - Generated on ${new Date().toLocaleString()}`, 14, y);
    
    y += 12;

    // Project Details Table
    doc.setFontSize(12);
    doc.setTextColor(15, 23, 42);
    doc.setFont("helvetica", "bold");
    doc.text("1. Project Details", 14, y);
    y += 6;

    const detailsRows = [
      ["Project Name", selectedProject.name],
      ["Status", selectedProject.status],
      ["Total Stack Layers", `${stackList.length} items`],
      ["Description", selectedProject.description || "N/A"]
    ];

    autoTable(doc, {
      startY: y,
      head: [["Attribute", "Details"]],
      body: detailsRows,
      theme: "striped",
      headStyles: { fillColor: [51, 65, 85] },
      styles: { fontSize: 9 },
    });

    y = (doc as typeof doc & { lastAutoTable?: { finalY: number } }).lastAutoTable?.finalY ?? y + 12;

    // Components Table
    doc.setFontSize(12);
    doc.setTextColor(15, 23, 42);
    doc.setFont("helvetica", "bold");
    doc.text("2. Architecture Components", 14, y);
    y += 6;

    const componentRows = nodes.map(n => [n.label, n.tech, n.desc]);

    autoTable(doc, {
      startY: y,
      head: [["Layer / Component", "Technology", "Description"]],
      body: componentRows,
      theme: "grid",
      headStyles: { fillColor: [124, 58, 237] }, // Violet
      styles: { fontSize: 8.5 },
      columnStyles: {
        0: { cellWidth: 50 },
        1: { cellWidth: 40 },
        2: { cellWidth: 90 }
      }
    });

    y = (doc as typeof doc & { lastAutoTable?: { finalY: number } }).lastAutoTable?.finalY ?? y + 12;

    // Flows Table
    if (y > 220) { doc.addPage(); y = 15; }
    doc.setFontSize(12);
    doc.setTextColor(15, 23, 42);
    doc.setFont("helvetica", "bold");
    doc.text("3. Component Interconnections & Data Flows", 14, y);
    y += 6;

    const flowRows = flows.map(f => [f.from, f.label, f.to]);

    autoTable(doc, {
      startY: y,
      head: [["Source Component", "Interface / Protocol", "Target Component"]],
      body: flowRows,
      theme: "grid",
      headStyles: { fillColor: [16, 185, 129] }, // Emerald
      styles: { fontSize: 8.5 }
    });

    doc.save(`${selectedProject.name.replace(/\s+/g, "_")}_architecture.pdf`);
  };

  return (
    <div style={{ padding: "28px 32px", maxWidth: 1100, margin: "0 auto" }}>
      <div style={{ display: "flex", justifyContent: "space-between", alignItems: "flex-start", marginBottom: 28, flexWrap: "wrap", gap: 16 }}>
        <div>
          <h1 style={{ fontSize: 22, fontWeight: 800, color: "#0F172A", letterSpacing: "-0.03em", display: "flex", alignItems: "center", gap: 8 }}>
            <GitBranch size={22} color="#7C3AED" /> Project Architecture
          </h1>
          <p style={{ fontSize: 13, color: "#64748B", marginTop: 4 }}>
            Explore visual topologies, custom tech stacks, and active data flows for your added projects.
          </p>
        </div>

        <div>
          <select 
            value={selectedProjectId} 
            onChange={(e) => setSelectedProjectId(e.target.value)}
            style={{
              padding: "8px 16px",
              fontSize: 14,
              fontWeight: 600,
              borderRadius: 10,
              border: "1.5px solid #E2E8F0",
              background: "#fff",
              color: "#0F172A",
              boxShadow: "0 2px 4px rgba(0,0,0,0.02)",
              cursor: "pointer",
              outline: "none"
            }}
          >
            {projects.map(p => (
              <option key={p.id} value={p.id}>{p.name}</option>
            ))}
          </select>
        </div>
      </div>

      {error && (
        <div style={{ color: "#DC2626", marginBottom: 12, fontWeight: 700 }}>{error}</div>
      )}

      {loading ? (
        <div style={{ display: "flex", justifyContent: "center", padding: 64 }}>
          <Loader2 size={32} color="#7C3AED" className="spin" />
        </div>
      ) : !selectedProject ? (
        <div className="card" style={{ padding: 48, textAlign: "center" }}>
          <Layers size={48} color="#CBD5E1" style={{ margin: "0 auto 16px" }} />
          <h3 style={{ fontSize: 16, fontWeight: 700, color: "#0F172A" }}>No Projects Found</h3>
          <p style={{ fontSize: 13, color: "#64748B", marginTop: 6 }}>Create your first project to unlock custom architecture maps!</p>
        </div>
      ) : (
        <div>
          {/* Main Info Card */}
          <div className="card" style={{ padding: 24, marginBottom: 24, display: "flex", justifyContent: "space-between", alignItems: "center", flexWrap: "wrap", gap: 16, background: "linear-gradient(135deg, #F8FAFC 0%, #EFF6FF 100%)" }}>
            <div>
              <span style={{ fontSize: 11, fontWeight: 700, letterSpacing: "0.05em", color: "#3B82F6", textTransform: "uppercase" }}>Selected Project</span>
              <h2 style={{ fontSize: 18, fontWeight: 800, color: "#0F172A", marginTop: 4 }}>{selectedProject.name} Architecture</h2>
              <p style={{ fontSize: 13, color: "#475569", marginTop: 4, maxWidth: 600 }}>{selectedProject.description}</p>
            </div>
            <div style={{ display: "flex", gap: 14, alignItems: "center" }}>
              <div style={{ background: "#fff", padding: "10px 16px", borderRadius: 10, border: "1px solid #E2E8F0", textAlign: "center" }}>
                <div style={{ fontSize: 11, color: "#64748B", fontWeight: 600 }}>Tech Stack</div>
                <div style={{ fontSize: 13, fontWeight: 800, color: "#2563EB", marginTop: 2 }}>{stackList.length} items</div>
              </div>
              <div style={{ background: "#fff", padding: "10px 16px", borderRadius: 10, border: "1px solid #E2E8F0", textAlign: "center" }}>
                <div style={{ fontSize: 11, color: "#64748B", fontWeight: 600 }}>Status</div>
                <div style={{ fontSize: 13, fontWeight: 800, color: "#10B981", marginTop: 2 }}>{selectedProject.status}</div>
              </div>

              {/* Premium Download Dropdown */}
              <div style={{ position: "relative" }}>
                <button
                  onClick={() => setIsDownloadOpen(!isDownloadOpen)}
                  style={{
                    display: "flex",
                    alignItems: "center",
                    gap: 8,
                    padding: "12px 18px",
                    background: "#fff",
                    color: "#0F172A",
                    border: "1px solid #E2E8F0",
                    borderRadius: 12,
                    fontSize: 13.5,
                    fontWeight: 700,
                    cursor: "pointer",
                    boxShadow: "0 2px 4px rgba(0,0,0,0.02)",
                    transition: "all 0.2s ease",
                    outline: "none"
                  }}
                  onMouseOver={(e) => (e.currentTarget.style.background = "#F8FAFC")}
                  onMouseOut={(e) => (e.currentTarget.style.background = "#fff")}
                >
                  <Download size={15} color="#475569" /> Download Spec
                </button>
                {isDownloadOpen && (
                  <div style={{
                    position: "absolute",
                    top: "calc(100% + 6px)",
                    right: 0,
                    background: "#fff",
                    border: "1px solid #E2E8F0",
                    borderRadius: 10,
                    boxShadow: "0 10px 15px -3px rgba(0,0,0,0.1), 0 4px 6px -2px rgba(0,0,0,0.05)",
                    padding: "6px",
                    zIndex: 99,
                    width: 190,
                    display: "flex",
                    flexDirection: "column",
                    gap: 4
                  }}>
                    <button
                      onClick={() => { exportPDF(); setIsDownloadOpen(false); }}
                      style={{
                        padding: "8px 12px",
                        textAlign: "left",
                        fontSize: 12.5,
                        fontWeight: 600,
                        color: "#334155",
                        background: "none",
                        border: "none",
                        borderRadius: 6,
                        cursor: "pointer",
                        width: "100%",
                        transition: "all 0.15s"
                      }}
                      onMouseOver={(e) => e.currentTarget.style.background = "#F1F5F9"}
                      onMouseOut={(e) => e.currentTarget.style.background = "none"}
                    >
                      📄 Download PDF Report
                    </button>
                    <button
                      onClick={() => { exportMarkdown(); setIsDownloadOpen(false); }}
                      style={{
                        padding: "8px 12px",
                        textAlign: "left",
                        fontSize: 12.5,
                        fontWeight: 600,
                        color: "#334155",
                        background: "none",
                        border: "none",
                        borderRadius: 6,
                        cursor: "pointer",
                        width: "100%",
                        transition: "all 0.15s"
                      }}
                      onMouseOver={(e) => e.currentTarget.style.background = "#F1F5F9"}
                      onMouseOut={(e) => e.currentTarget.style.background = "none"}
                    >
                      📝 Download Markdown
                    </button>
                    <button
                      onClick={() => { exportJSON(); setIsDownloadOpen(false); }}
                      style={{
                        padding: "8px 12px",
                        textAlign: "left",
                        fontSize: 12.5,
                        fontWeight: 600,
                        color: "#334155",
                        background: "none",
                        border: "none",
                        borderRadius: 6,
                        cursor: "pointer",
                        width: "100%",
                        transition: "all 0.15s"
                      }}
                      onMouseOver={(e) => e.currentTarget.style.background = "#F1F5F9"}
                      onMouseOut={(e) => e.currentTarget.style.background = "none"}
                    >
                      ⚙️ Download JSON Schema
                    </button>
                  </div>
                )}
              </div>
              
              {/* Premium Architecture Editor Trigger Button */}
              <button
                onClick={() => setIsEditModalOpen(true)}
                style={{
                  display: "flex",
                  alignItems: "center",
                  gap: 8,
                  padding: "12px 20px",
                  background: "linear-gradient(135deg, #7C3AED 0%, #6D28D9 100%)",
                  color: "#fff",
                  border: "none",
                  borderRadius: 12,
                  fontSize: 13.5,
                  fontWeight: 700,
                  cursor: "pointer",
                  boxShadow: "0 4px 14px rgba(124, 58, 237, 0.25)",
                  transition: "all 0.25s ease",
                  outline: "none"
                }}
                onMouseOver={(e) => (e.currentTarget.style.transform = "translateY(-1px)")}
                onMouseOut={(e) => (e.currentTarget.style.transform = "translateY(0)")}
              >
                <Edit2 size={15} /> Design Architecture
              </button>
            </div>
          </div>

          {/* System Components Grid */}
          <div style={{ marginBottom: 28 }}>
            <h3 style={{ fontSize: 14, fontWeight: 700, color: "#0F172A", marginBottom: 12 }}>Architecture Components</h3>
            <div style={{ display: "grid", gridTemplateColumns: "repeat(auto-fill,minmax(300px,1fr))", gap: 14 }}>
              {nodes.map(n => (
                <div key={n.id} style={{ background: "#fff", border: "1px solid #E2E8F0", borderRadius: 12, padding: 18, display: "flex", gap: 14, alignItems: "flex-start", boxShadow: "0 2px 8px rgba(0,0,0,0.02)" }}>
                  <div style={{ width:42, height:42, borderRadius:10, background:`${n.color}15`, display:"flex", alignItems:"center", justifyContent:"center", color:n.color, flexShrink:0 }}>{n.icon}</div>
                  <div>
                    <div style={{ fontSize: 14, fontWeight: 700, color: "#0F172A" }}>{n.label}</div>
                    <div style={{ fontSize: 12, fontWeight: 600, color: n.color, marginTop: 2 }}>{n.tech}</div>
                    <div style={{ fontSize: 12, color: "#64748B", marginTop: 5, lineHeight: 1.5 }}>{n.desc}</div>
                  </div>
                </div>
              ))}
            </div>
          </div>

          {/* Data Flow (Component Interconnections) */}
          <div style={{ marginBottom: 28 }}>
            <h3 style={{ fontSize: 14, fontWeight: 700, color: "#0F172A", marginBottom: 12 }}>Component Interconnection</h3>
            <div style={{ background: "#fff", border: "1px solid #E2E8F0", borderRadius: 12, padding: 20, display: "flex", flexDirection: "column", gap: 10 }}>
              {flows.length === 0 ? (
                <div style={{ padding: "20px", textAlign: "center", color: "#64748B", fontSize: 13 }}>Configure your technology stack layers to auto-generate data flows.</div>
              ) : (
                flows.map((f, i) => (
                  <div key={i} style={{ display: "flex", alignItems: "center", gap: 12, padding: "10px 14px", background: "#F8FAFC", borderRadius: 8 }}>
                    <span style={{ fontSize: 13, fontWeight: 700, color: "#0F172A", minWidth: 150 }}>{f.from}</span>
                    <div style={{ display: "flex", alignItems: "center", gap: 6, flex: 1, color: "#94A3B8" }}>
                      <div style={{ flex: 1, height: 1, background: "linear-gradient(90deg,#CBD5E1,#94A3B8)" }} />
                      <span style={{ fontSize: 11, color: "#64748B", whiteSpace: "nowrap", fontWeight: 600 }}>{f.label}</span>
                      <div style={{ flex: 1, height: 1, background: "linear-gradient(90deg,#94A3B8,#CBD5E1)" }} />
                      <ArrowRight size={14} color="#94A3B8" />
                    </div>
                    <span style={{ fontSize: 13, fontWeight: 700, color: "#0F172A", minWidth: 150, textAlign: "right" }}>{f.to}</span>
                  </div>
                ))
              )}
            </div>
          </div>

          {/* Tech Stack Blueprint Table */}
          <div>
            <h3 style={{ fontSize: 14, fontWeight: 700, color: "#0F172A", marginBottom: 12 }}>Tech Stack Blueprint</h3>
            <div style={{ background: "#fff", border: "1px solid #E2E8F0", borderRadius: 12, overflow: "hidden" }}>
              {stackList.length === 0 ? (
                <div style={{ padding: "20px", textAlign: "center", color: "#64748B", fontSize: 13 }}>No blueprint items configured.</div>
              ) : (
                stackList.map((item, idx) => (
                  <div key={idx} style={{ display: "grid", gridTemplateColumns: "220px 1fr", padding: "12px 18px", borderBottom: idx < stackList.length - 1 ? "1px solid #F1F5F9" : "none", background: idx % 2 === 0 ? "#fff" : "#FAFAFA", alignItems: "center" }}>
                    <span style={{ fontSize: 12.5, color: "#64748B", fontWeight: 500 }}>
                      {idx === 0 ? "Frontend UI / Mobile" : idx === 1 ? "Backend Services" : idx === 2 ? "Database / Storage" : `Custom Auxiliary Service ${idx - 2}`}
                    </span>
                    <span style={{ fontSize: 13, fontWeight: 700, color: "#7C3AED" }}>{item}</span>
                  </div>
                ))
              )}
            </div>
          </div>
        </div>
      )}

      {/* High-Fidelity Architecture Design Modal */}
      {isEditModalOpen && (
        <div style={{
          position: "fixed",
          top: 0,
          left: 0,
          width: "100vw",
          height: "100vh",
          background: "rgba(15, 23, 42, 0.4)",
          backdropFilter: "blur(6px)",
          display: "flex",
          justifyContent: "center",
          alignItems: "center",
          zIndex: 1000,
          animation: "fadeIn 0.2s ease-out"
        }}>
          <div style={{
            background: "#fff",
            borderRadius: 18,
            width: "100%",
            maxWidth: 540,
            maxHeight: "90vh",
            overflowY: "auto",
            padding: 28,
            boxShadow: "0 20px 25px -5px rgba(0, 0, 0, 0.1), 0 10px 10px -5px rgba(0, 0, 0, 0.04)",
            border: "1px solid #E2E8F0"
          }}>
            {/* Modal Header */}
            <div style={{ display: "flex", justifyContent: "space-between", alignItems: "flex-start", marginBottom: 20 }}>
              <div>
                <h3 style={{ fontSize: 18, fontWeight: 800, color: "#0F172A", display: "flex", alignItems: "center", gap: 8 }}>
                  <GitBranch size={18} color="#7C3AED" /> System Architecture Canvas
                </h3>
                <p style={{ fontSize: 12, color: "#64748B", marginTop: 4 }}>
                  Map your technical components, software layers, and custom dependencies.
                </p>
              </div>
              <button 
                onClick={() => setIsEditModalOpen(false)}
                style={{ background: "none", border: "none", color: "#64748B", cursor: "pointer", padding: 4, borderRadius: "50%", display: "flex", alignItems: "center", justifyContent: "center" }}
                onMouseOver={(e) => e.currentTarget.style.background = "#F1F5F9"}
                onMouseOut={(e) => e.currentTarget.style.background = "none"}
              >
                <X size={20} />
              </button>
            </div>

            {/* Modal Body / Inputs */}
            <div style={{ display: "flex", flexDirection: "column", gap: 16 }}>
              {/* Frontend Layer */}
              <div>
                <label style={{ fontSize: 12, fontWeight: 700, color: "#334155", display: "flex", alignItems: "center", gap: 6, marginBottom: 6 }}>
                  <Monitor size={14} color="#7C3AED" /> Frontend UI Layer
                </label>
                <input 
                  type="text"
                  value={feInput}
                  onChange={(e) => setFeInput(e.target.value)}
                  placeholder="e.g. Next.js, React Native, HTML/CSS"
                  style={{
                    width: "100%",
                    padding: "10px 14px",
                    borderRadius: 10,
                    border: "1.5px solid #E2E8F0",
                    fontSize: 13.5,
                    outline: "none",
                    transition: "all 0.2s"
                  }}
                  onFocus={(e) => e.currentTarget.style.borderColor = "#7C3AED"}
                  onBlur={(e) => e.currentTarget.style.borderColor = "#E2E8F0"}
                />
              </div>

              {/* Backend Layer */}
              <div>
                <label style={{ fontSize: 12, fontWeight: 700, color: "#334155", display: "flex", alignItems: "center", gap: 6, marginBottom: 6 }}>
                  <Server size={14} color="#F97316" /> Backend API Layer
                </label>
                <input 
                  type="text"
                  value={beInput}
                  onChange={(e) => setBeInput(e.target.value)}
                  placeholder="e.g. Express.js, NestJS, Go/FastAPI"
                  style={{
                    width: "100%",
                    padding: "10px 14px",
                    borderRadius: 10,
                    border: "1.5px solid #E2E8F0",
                    fontSize: 13.5,
                    outline: "none",
                    transition: "all 0.2s"
                  }}
                  onFocus={(e) => e.currentTarget.style.borderColor = "#F97316"}
                  onBlur={(e) => e.currentTarget.style.borderColor = "#E2E8F0"}
                />
              </div>

              {/* Database Layer */}
              <div>
                <label style={{ fontSize: 12, fontWeight: 700, color: "#334155", display: "flex", alignItems: "center", gap: 6, marginBottom: 6 }}>
                  <Database size={14} color="#10B981" /> Database Model / Storage
                </label>
                <input 
                  type="text"
                  value={dbInput}
                  onChange={(e) => setDbInput(e.target.value)}
                  placeholder="e.g. PostgreSQL, MongoDB, Prisma + SQLite"
                  style={{
                    width: "100%",
                    padding: "10px 14px",
                    borderRadius: 10,
                    border: "1.5px solid #E2E8F0",
                    fontSize: 13.5,
                    outline: "none",
                    transition: "all 0.2s"
                  }}
                  onFocus={(e) => e.currentTarget.style.borderColor = "#10B981"}
                  onBlur={(e) => e.currentTarget.style.borderColor = "#E2E8F0"}
                />
              </div>

              {/* Dynamic Custom Auxiliary Services */}
              <div style={{ borderTop: "1px solid #F1F5F9", paddingTop: 16 }}>
                <label style={{ fontSize: 12, fontWeight: 700, color: "#334155", display: "flex", alignItems: "center", gap: 6, marginBottom: 8 }}>
                  <Cpu size={14} color="#2563EB" /> Auxiliary Services & Tools
                </label>
                
                {/* List of active custom services */}
                {customServices.length > 0 && (
                  <div style={{ display: "flex", flexDirection: "column", gap: 8, marginBottom: 12 }}>
                    {customServices.map((service, index) => (
                      <div key={index} style={{
                        display: "flex",
                        justifyContent: "space-between",
                        alignItems: "center",
                        padding: "8px 12px",
                        background: "#F8FAFC",
                        borderRadius: 8,
                        border: "1px solid #E2E8F0"
                      }}>
                        <span style={{ fontSize: 13, fontWeight: 600, color: "#334155" }}>{service}</span>
                        <button 
                          onClick={() => handleRemoveCustomService(index)}
                          style={{
                            background: "none",
                            border: "none",
                            color: "#EF4444",
                            cursor: "pointer",
                            padding: 2,
                            borderRadius: 4
                          }}
                        >
                          <Trash2 size={14} />
                        </button>
                      </div>
                    ))}
                  </div>
                )}

                {/* Add new custom service input */}
                <div style={{ display: "flex", gap: 8 }}>
                  <input 
                    type="text"
                    value={newCustomService}
                    onChange={(e) => setNewCustomService(e.target.value)}
                    placeholder="Add service (e.g. Redis, RabbitMQ, Docker, AWS)"
                    style={{
                      flex: 1,
                      padding: "8px 12px",
                      borderRadius: 8,
                      border: "1.5px solid #E2E8F0",
                      fontSize: 13,
                      outline: "none"
                    }}
                  />
                  <button
                    onClick={handleAddCustomService}
                    style={{
                      display: "flex",
                      alignItems: "center",
                      gap: 4,
                      padding: "8px 16px",
                      background: "#F1F5F9",
                      color: "#334155",
                      border: "none",
                      borderRadius: 8,
                      fontSize: 12.5,
                      fontWeight: 700,
                      cursor: "pointer",
                      transition: "all 0.2s"
                    }}
                    onMouseOver={(e) => e.currentTarget.style.background = "#E2E8F0"}
                    onMouseOut={(e) => e.currentTarget.style.background = "#F1F5F9"}
                  >
                    <Plus size={14} /> Add
                  </button>
                </div>
              </div>
            </div>

            {/* Modal Footer Actions */}
            <div style={{ display: "flex", justifyContent: "flex-end", gap: 12, marginTop: 28, borderTop: "1px solid #F1F5F9", paddingTop: 20 }}>
              <button
                onClick={() => setIsEditModalOpen(false)}
                disabled={saving}
                style={{
                  padding: "10px 20px",
                  background: "#fff",
                  color: "#64748B",
                  border: "1px solid #E2E8F0",
                  borderRadius: 10,
                  fontSize: 13,
                  fontWeight: 700,
                  cursor: "pointer",
                  outline: "none"
                }}
              >
                Cancel
              </button>
              
              <button
                onClick={handleSaveArchitecture}
                disabled={saving}
                style={{
                  display: "flex",
                  alignItems: "center",
                  gap: 8,
                  padding: "10px 24px",
                  background: "linear-gradient(135deg, #7C3AED 0%, #6D28D9 100%)",
                  color: "#fff",
                  border: "none",
                  borderRadius: 10,
                  fontSize: 13,
                  fontWeight: 700,
                  cursor: "pointer",
                  boxShadow: "0 4px 10px rgba(124, 58, 237, 0.2)",
                  outline: "none"
                }}
              >
                {saving ? (
                  <>
                    <Loader2 size={14} className="spin" /> Saving...
                  </>
                ) : (
                  <>
                    <Check size={14} /> Save Architecture
                  </>
                )}
              </button>
            </div>
          </div>
        </div>
      )}

      <style>{`.spin{animation:spin .8s linear infinite}@keyframes spin{to{transform:rotate(360deg)}}`}</style>
    </div>
  );
}

