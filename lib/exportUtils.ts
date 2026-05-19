import jsPDF from "jspdf";
import autoTable from "jspdf-autotable";

export function exportToJSON(data: any[], filename: string) {
  const json = JSON.stringify(data, null, 2);
  const blob = new Blob([json], { type: "application/json" });
  const url = URL.createObjectURL(blob);
  const a = document.createElement("a");
  a.href = url;
  a.download = `${filename}.json`;
  a.click();
  URL.revokeObjectURL(url);
}

export function exportToCSV(data: any[], filename: string, columns: string[], accessors: string[]) {
  const header = columns.join(",");
  const rows = data.map((item) => {
    return accessors
      .map((acc) => {
        let val = item[acc];
        if (typeof val === "object" && val !== null) {
          val = JSON.stringify(val);
        }
        val = String(val ?? "").replace(/"/g, '""'); // escape quotes
        return `"${val}"`;
      })
      .join(",");
  });

  const csvContent = [header, ...rows].join("\n");
  const blob = new Blob([csvContent], { type: "text/csv;charset=utf-8;" });
  const url = URL.createObjectURL(blob);
  const a = document.createElement("a");
  a.href = url;
  a.download = `${filename}.csv`;
  a.click();
  URL.revokeObjectURL(url);
}

export function exportToPDF(data: any[], filename: string, title: string, columns: string[], accessors: string[]) {
  const doc = new jsPDF();
  
  doc.setFontSize(16);
  doc.text(title, 14, 15);
  doc.setFontSize(10);
  doc.text(`Exported on: ${new Date().toLocaleString()}`, 14, 22);

  const tableData = data.map((item) => {
    return accessors.map((acc) => {
      let val = item[acc];
      if (typeof val === "object" && val !== null) {
        val = JSON.stringify(val);
      }
      return String(val ?? "");
    });
  });

  autoTable(doc, {
    startY: 28,
    head: [columns],
    body: tableData,
    styles: { fontSize: 8 },
    headStyles: { fillColor: [37, 99, 235] },
  });

  doc.save(`${filename}.pdf`);
}

export function exportSingleProjectJSON(project: any) {
  const totalHours = project.updateEntries?.reduce((sum: number, entry: any) => sum + (entry.totalHours ?? 0), 0) ?? 0;
  const totalLogs = project.updateEntries?.length ?? 0;
  const totalDeployments = project.deployments?.length ?? 0;
  const totalPrompts = project.prompts?.length ?? 0;
  const totalReferences = project.references?.length ?? 0;
  const totalMeetings = project.meetings?.length ?? 0;
  const openBugs = project.bugs?.filter((b: any) => b.status === "OPEN").length ?? 0;

  const successfulDeploys = project.deployments?.filter((d: any) => d.status === "SUCCESS" || d.status === "COMPLETED").length ?? 0;
  const deploySuccessRate = totalDeployments > 0 ? Math.round((successfulDeploys / totalDeployments) * 100) : 100;

  const superProject = {
    ...project,
    analytics: {
      totalHours,
      totalLogs,
      totalDeployments,
      deploySuccessRate,
      totalPrompts,
      totalReferences,
      totalMeetings,
      openBugs
    }
  };

  const json = JSON.stringify(superProject, null, 2);
  const blob = new Blob([json], { type: "application/json" });
  const url = URL.createObjectURL(blob);
  const a = document.createElement("a");
  a.href = url;
  a.download = `${project.name.replace(/\s+/g, "_")}_master_export.json`;
  a.click();
  URL.revokeObjectURL(url);
}

export function exportSingleProjectCSV(project: any) {
  const lines: string[] = [];
  lines.push(`=============================================================================`);
  lines.push(`MASTER EXPORT: ${project.name.toUpperCase()}`);
  lines.push(`=============================================================================`);
  lines.push(`Exported on: ${new Date().toLocaleString()}`);
  lines.push("");

  // Section 1: Overview
  lines.push("--- PROJECT OVERVIEW & ARCHITECTURE ---");
  lines.push(`Project Name,"${(project.name || "").replace(/"/g, '""')}"`);
  lines.push(`Description,"${(project.description || "").replace(/"/g, '""')}"`);
  lines.push(`Status,${project.status}`);
  lines.push(`Progress,${project.progress}%`);
  
  let stack = [];
  try {
    stack = typeof project.stack === "string" ? JSON.parse(project.stack) : (project.stack || []);
  } catch {
    stack = [];
  }
  lines.push(`Tech Stack Layers,"${stack.join(", ")}"`);
  lines.push(`Repository URL,${project.repoUrl || "N/A"}`);
  lines.push(`Live App URL,${project.liveUrl || "N/A"}`);
  lines.push("");

  // Section 2: Analytics
  const totalHours = project.updateEntries?.reduce((sum: number, entry: any) => sum + (entry.totalHours ?? 0), 0) ?? 0;
  const totalLogs = project.updateEntries?.length ?? 0;
  const totalDeployments = project.deployments?.length ?? 0;
  const totalPrompts = project.prompts?.length ?? 0;
  const totalReferences = project.references?.length ?? 0;
  const totalMeetings = project.meetings?.length ?? 0;
  const openBugs = project.bugs?.filter((b: any) => b.status === "OPEN").length ?? 0;
  const successfulDeploys = project.deployments?.filter((d: any) => d.status === "SUCCESS" || d.status === "COMPLETED").length ?? 0;
  const deploySuccessRate = totalDeployments > 0 ? Math.round((successfulDeploys / totalDeployments) * 100) : 100;

  lines.push("--- ANALYTICS SUMMARY ---");
  lines.push(`Total Development Hours,${totalHours}`);
  lines.push(`Total Engineering Logs,${totalLogs}`);
  lines.push(`Total Deployments,${totalDeployments}`);
  lines.push(`Deployment Success Rate,${deploySuccessRate}%`);
  lines.push(`Total AI Prompts Saved,${totalPrompts}`);
  lines.push(`Total Reference Links,${totalReferences}`);
  lines.push(`Total Meetings Logged,${totalMeetings}`);
  lines.push(`Open Bugs,${openBugs}`);
  lines.push("");

  // Section 3: Engineering Log
  lines.push("--- ENGINEERING LOGS (NEW) ---");
  lines.push("Date,Version,Module,Feature,Type,Status,Hours,Success,Reverted,Description,What Was Tried,Issue Faced,Root Cause,Solution Applied,AI Prompt Used,DB Changes,API Changes,UIChanges");
  if (project.updateEntries && project.updateEntries.length > 0) {
    project.updateEntries.forEach((log: any) => {
      const feat = (log.featureName || log.moduleName || "").replace(/"/g, '""');
      const desc = (log.description || "").replace(/"/g, '""');
      const tried = (log.whatWasTried || "").replace(/"/g, '""');
      const issue = (log.issueFaced || "").replace(/"/g, '""');
      const root = (log.rootCause || "").replace(/"/g, '""');
      const sol = (log.solutionApplied || "").replace(/"/g, '""');
      const prompt = (log.aiPromptUsed || "").replace(/"/g, '""');
      const db = (log.dbChanges || "").replace(/"/g, '""');
      const api = (log.apiChanges || "").replace(/"/g, '""');
      const ui = (log.uiChanges || "").replace(/"/g, '""');
      lines.push(`"${log.date ? new Date(log.date).toLocaleDateString() : "N/A"}",${log.version || "v1.0"},"${log.moduleName || "N/A"}","${feat}",${log.taskType || "FEATURE"},${log.status || "IN_PROGRESS"},${log.totalHours},${log.wasSuccessful ? "Yes" : "No"},${log.wasReverted ? "Yes" : "No"},"${desc}","${tried}","${issue}","${root}","${sol}","${prompt}","${db}","${api}","${ui}"`);
    });
  } else {
    lines.push("No logs recorded.");
  }
  lines.push("");

  // Section 4: AI Prompts
  lines.push("--- AI PROMPT BANK ---");
  lines.push("Title,Category,Model,Stars,Use Count,Content");
  if (project.prompts && project.prompts.length > 0) {
    project.prompts.forEach((p: any) => {
      const title = (p.title || "").replace(/"/g, '""');
      const content = (p.content || "").replace(/"/g, '""');
      lines.push(`"${title}",${p.category || "GENERAL"},${p.model || "GPT4O"},${p.stars},${p.useCount},"${content}"`);
    });
  } else {
    lines.push("No prompts saved.");
  }
  lines.push("");

  // Section 5: References
  lines.push("--- REFERENCES ---");
  lines.push("Title,Type,URL,Description,Notes");
  if (project.references && project.references.length > 0) {
    project.references.forEach((r: any) => {
      const title = (r.title || "").replace(/"/g, '""');
      const desc = (r.description || "").replace(/"/g, '""');
      const notes = (r.notes || "").replace(/"/g, '""');
      lines.push(`"${title}",${r.type || "DOCS"},${r.url || "N/A"},"${desc}","${notes}"`);
    });
  } else {
    lines.push("No references added.");
  }
  lines.push("");

  // Section 6: Version History
  lines.push("--- VERSION HISTORY ---");
  lines.push("Version,Label,Stable,Reverted,Description,Changes,Why Changed");
  if (project.projectVersions && project.projectVersions.length > 0) {
    project.projectVersions.forEach((v: any) => {
      const desc = (v.description || "").replace(/"/g, '""');
      const changes = (v.changes || "").replace(/"/g, '""');
      const why = (v.whyChanged || "").replace(/"/g, '""');
      lines.push(`${v.version},${v.label || "STABLE"},${v.isStable ? "Yes" : "No"},${v.isReverted ? "Yes" : "No"},"${desc}","${changes}","${why}"`);
    });
  } else {
    lines.push("No version history logged.");
  }
  lines.push("");

  // Section 7: Deployments
  lines.push("--- DEPLOYMENTS ---");
  lines.push("Version,Environment,Status,Platform,Branch,Commit SHA,Duration (sec),Live URL,Date");
  if (project.deployments && project.deployments.length > 0) {
    project.deployments.forEach((d: any) => {
      lines.push(`${d.version || "N/A"},${d.environment || "N/A"},${d.status || "N/A"},${d.platform || "N/A"},${d.branch || "N/A"},${d.sha || "N/A"},${d.duration || "N/A"},${d.liveUrl || "N/A"},"${d.createdAt ? new Date(d.createdAt).toLocaleDateString() : "N/A"}"`);
    });
  } else {
    lines.push("No deployments recorded.");
  }

  const csvContent = lines.join("\n");
  const blob = new Blob([csvContent], { type: "text/csv;charset=utf-8;" });
  const url = URL.createObjectURL(blob);
  const a = document.createElement("a");
  a.href = url;
  a.download = `${project.name.replace(/\s+/g, "_")}_master_export.csv`;
  a.click();
  URL.revokeObjectURL(url);
}

export function exportSingleProjectPDF(project: any) {
  const doc = new jsPDF();
  let y = 15;

  // Title
  doc.setFontSize(22);
  doc.setTextColor(37, 99, 235); // Lucide style blue
  doc.setFont("helvetica", "bold");
  doc.text(project.name, 14, y);
  
  y += 8;
  doc.setFontSize(10);
  doc.setTextColor(100, 116, 139);
  doc.setFont("helvetica", "normal");
  doc.text(`Master Project Dossier — Exported on: ${new Date().toLocaleString()}`, 14, y);

  y += 12;

  // Overview Header
  doc.setFontSize(14);
  doc.setTextColor(15, 23, 42);
  doc.setFont("helvetica", "bold");
  doc.text("1. Project Overview & Blueprint", 14, y);
  y += 6;

  doc.setFontSize(10);
  doc.setTextColor(51, 65, 85);
  doc.setFont("helvetica", "normal");
  
  const desc = project.description || "No description provided.";
  const splitDesc = doc.splitTextToSize(desc, 180);
  doc.text(splitDesc, 14, y);
  y += splitDesc.length * 5 + 4;

  let stack = [];
  try {
    stack = typeof project.stack === "string" ? JSON.parse(project.stack) : (project.stack || []);
  } catch {
    stack = [];
  }

  const overviewRows = [
    ["Status", project.status],
    ["Progress", `${project.progress}%`],
    ["Tech Stack Layers", stack.join(", ") || "N/A"],
    ["Repository", project.repoUrl || "N/A"],
    ["Live Site URL", project.liveUrl || "N/A"],
  ];

  autoTable(doc, {
    startY: y,
    head: [["Attribute", "Value"]],
    body: overviewRows,
    theme: "striped",
    headStyles: { fillColor: [51, 65, 85] },
    margin: { left: 14, right: 14 },
    styles: { fontSize: 9 },
  });

  y = (doc as any).lastAutoTable.finalY + 12;

  // SECTION 2: ANALYTICS SUMMARY
  if (y > 220) { doc.addPage(); y = 15; }
  doc.setFontSize(14);
  doc.setTextColor(15, 23, 42);
  doc.setFont("helvetica", "bold");
  doc.text("2. Development & Project Analytics", 14, y);
  y += 6;

  const totalHours = project.updateEntries?.reduce((sum: number, entry: any) => sum + (entry.totalHours ?? 0), 0) ?? 0;
  const totalLogs = project.updateEntries?.length ?? 0;
  const totalDeployments = project.deployments?.length ?? 0;
  const totalPrompts = project.prompts?.length ?? 0;
  const totalReferences = project.references?.length ?? 0;
  const totalMeetings = project.meetings?.length ?? 0;
  const openBugs = project.bugs?.filter((b: any) => b.status === "OPEN").length ?? 0;
  const successfulDeploys = project.deployments?.filter((d: any) => d.status === "SUCCESS" || d.status === "COMPLETED").length ?? 0;
  const deploySuccessRate = totalDeployments > 0 ? Math.round((successfulDeploys / totalDeployments) * 100) : 100;

  const analyticsRows = [
    ["Total Development Hours logged", `${totalHours} hours`],
    ["Total Engineering Logs entered", `${totalLogs} logs`],
    ["Total Saved AI Prompts", `${totalPrompts} prompts`],
    ["Total Reference Links stored", `${totalReferences} references`],
    ["Total Deployments recorded", `${totalDeployments} deployments`],
    ["Deployment Success Rate", `${deploySuccessRate}%`],
    ["Total Meetings logged", `${totalMeetings} sessions`],
    ["Open Bugs currently active", `${openBugs} bugs`],
  ];

  autoTable(doc, {
    startY: y,
    head: [["Metric Category", "Summary Value"]],
    body: analyticsRows,
    theme: "striped",
    headStyles: { fillColor: [59, 130, 246] },
    margin: { left: 14, right: 14 },
    styles: { fontSize: 9 },
  });

  y = (doc as any).lastAutoTable.finalY + 12;

  // SECTION 3: ENGINEERING LOGS
  if (y > 220) { doc.addPage(); y = 15; }
  doc.setFontSize(14);
  doc.setTextColor(15, 23, 42);
  doc.setFont("helvetica", "bold");
  doc.text("3. Engineering Logs (NEW)", 14, y);
  y += 6;

  if (project.updateEntries && project.updateEntries.length > 0) {
    const logHeaders = ["Date", "Version", "Module/Feature", "Type", "Status", "Hours", "Success"];
    const logRows = project.updateEntries.map((log: any) => [
      log.date ? new Date(log.date).toLocaleDateString() : "N/A",
      log.version || "v1.0",
      log.featureName || log.moduleName || "N/A",
      log.taskType || "N/A",
      log.status || "N/A",
      `${log.totalHours}h`,
      log.wasSuccessful ? "Success" : "Failed",
    ]);

    autoTable(doc, {
      startY: y,
      head: [logHeaders],
      body: logRows,
      theme: "grid",
      headStyles: { fillColor: [16, 185, 129] },
      margin: { left: 14, right: 14 },
      styles: { fontSize: 8.5 },
    });
    y = (doc as any).lastAutoTable.finalY + 12;
  } else {
    doc.setFontSize(10);
    doc.setFont("helvetica", "italic");
    doc.setTextColor(100, 116, 139);
    doc.text("No engineering logs recorded.", 14, y);
    y += 10;
  }

  // SECTION 4: AI PROMPT BANK
  if (y > 220) { doc.addPage(); y = 15; }
  doc.setFontSize(14);
  doc.setTextColor(15, 23, 42);
  doc.setFont("helvetica", "bold");
  doc.text("4. Saved AI Prompt Bank", 14, y);
  y += 6;

  if (project.prompts && project.prompts.length > 0) {
    const promptHeaders = ["Title", "Category", "AI Model", "Stars", "Use Count"];
    const promptRows = project.prompts.map((p: any) => [
      p.title || "N/A",
      p.category || "N/A",
      p.model || "N/A",
      `${p.stars} *`,
      `${p.useCount}x`,
    ]);

    autoTable(doc, {
      startY: y,
      head: [promptHeaders],
      body: promptRows,
      theme: "grid",
      headStyles: { fillColor: [124, 58, 237] },
      margin: { left: 14, right: 14 },
      styles: { fontSize: 8.5 },
    });
    y = (doc as any).lastAutoTable.finalY + 12;
  } else {
    doc.setFontSize(10);
    doc.setFont("helvetica", "italic");
    doc.setTextColor(100, 116, 139);
    doc.text("No prompts saved in memory bank for this project.", 14, y);
    y += 10;
  }

  // SECTION 5: REFERENCES
  if (y > 220) { doc.addPage(); y = 15; }
  doc.setFontSize(14);
  doc.setTextColor(15, 23, 42);
  doc.setFont("helvetica", "bold");
  doc.text("5. References & Links", 14, y);
  y += 6;

  if (project.references && project.references.length > 0) {
    const refHeaders = ["Title", "Category", "URL", "Helpful"];
    const refRows = project.references.map((ref: any) => [
      ref.title || "N/A",
      ref.type || "N/A",
      ref.url || "N/A",
      ref.wasHelpful ? "Yes" : "No",
    ]);

    autoTable(doc, {
      startY: y,
      head: [refHeaders],
      body: refRows,
      theme: "grid",
      headStyles: { fillColor: [249, 115, 22] },
      margin: { left: 14, right: 14 },
      styles: { fontSize: 8.5 },
    });
    y = (doc as any).lastAutoTable.finalY + 12;
  } else {
    doc.setFontSize(10);
    doc.setFont("helvetica", "italic");
    doc.setTextColor(100, 116, 139);
    doc.text("No reference links recorded.", 14, y);
    y += 10;
  }

  // SECTION 6: VERSION HISTORY
  if (y > 220) { doc.addPage(); y = 15; }
  doc.setFontSize(14);
  doc.setTextColor(15, 23, 42);
  doc.setFont("helvetica", "bold");
  doc.text("6. Version Release History", 14, y);
  y += 6;

  if (project.projectVersions && project.projectVersions.length > 0) {
    const verHeaders = ["Version", "Label", "Stable", "Reverted", "Date"];
    const verRows = project.projectVersions.map((v: any) => [
      v.version || "N/A",
      v.label || "STABLE",
      v.isStable ? "Yes" : "No",
      v.isReverted ? "Yes" : "No",
      v.createdAt ? new Date(v.createdAt).toLocaleDateString() : "N/A",
    ]);

    autoTable(doc, {
      startY: y,
      head: [verHeaders],
      body: verRows,
      theme: "grid",
      headStyles: { fillColor: [139, 92, 246] },
      margin: { left: 14, right: 14 },
      styles: { fontSize: 8.5 },
    });
    y = (doc as any).lastAutoTable.finalY + 12;
  } else {
    doc.setFontSize(10);
    doc.setFont("helvetica", "italic");
    doc.setTextColor(100, 116, 139);
    doc.text("No version history logged for this project.", 14, y);
    y += 10;
  }

  // SECTION 7: DEPLOYMENTS
  if (y > 220) { doc.addPage(); y = 15; }
  doc.setFontSize(14);
  doc.setTextColor(15, 23, 42);
  doc.setFont("helvetica", "bold");
  doc.text("7. Deployments Registry", 14, y);
  y += 6;

  if (project.deployments && project.deployments.length > 0) {
    const depHeaders = ["Version", "Environment", "Platform", "Branch", "Status", "Date"];
    const depRows = project.deployments.map((dep: any) => [
      dep.version || "N/A",
      dep.environment || "N/A",
      dep.platform || "N/A",
      dep.branch || "N/A",
      dep.status || "N/A",
      dep.createdAt ? new Date(dep.createdAt).toLocaleDateString() : "N/A",
    ]);

    autoTable(doc, {
      startY: y,
      head: [depHeaders],
      body: depRows,
      theme: "grid",
      headStyles: { fillColor: [14, 165, 233] },
      margin: { left: 14, right: 14 },
      styles: { fontSize: 8.5 },
    });
  } else {
    doc.setFontSize(10);
    doc.setFont("helvetica", "italic");
    doc.setTextColor(100, 116, 139);
    doc.text("No deployments recorded.", 14, y);
  }

  doc.save(`${project.name.replace(/\s+/g, "_")}_master_export.pdf`);
}
