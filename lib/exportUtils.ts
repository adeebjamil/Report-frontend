import jsPDF from "jspdf";
import autoTable from "jspdf-autotable";

function safeString(v: unknown) {
  if (v === null || v === undefined) return "";
  if (typeof v === "object") return JSON.stringify(v);
  return String(v);
}

export function exportToJSON(data: unknown[], filename: string) {
  const json = JSON.stringify(data, null, 2);
  const blob = new Blob([json], { type: "application/json" });
  const url = URL.createObjectURL(blob);
  const a = document.createElement("a");
  a.href = url;
  a.download = `${filename}.json`;
  a.click();
  URL.revokeObjectURL(url);
}

export function exportToCSV(data: unknown[], filename: string, columns: string[], accessors: string[]) {
  const header = columns.join(",");
  const rows = data.map((item) => {
    const rowItem = item as Record<string, unknown>;
    return accessors
      .map((acc) => {
        const raw = rowItem[acc];
        const val = safeString(raw).replace(/"/g, '""'); // escape quotes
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

export function exportToPDF(data: unknown[], filename: string, title: string, columns: string[], accessors: string[]) {
  const doc = new jsPDF();

  doc.setFontSize(16);
  doc.text(title, 14, 15);
  doc.setFontSize(10);
  doc.text(`Exported on: ${new Date().toLocaleString()}`, 14, 22);

  const tableData = data.map((item) => {
    const rowItem = item as Record<string, unknown>;
    return accessors.map((acc) => safeString(rowItem[acc]));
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

export function exportSingleProjectJSON(project: Record<string, unknown>) {
  const updateEntries = Array.isArray(project.updateEntries) ? project.updateEntries as unknown[] : [];
  const deployments = Array.isArray(project.deployments) ? project.deployments as unknown[] : [];
  const prompts = Array.isArray(project.prompts) ? project.prompts as unknown[] : [];
  const references = Array.isArray(project.references) ? project.references as unknown[] : [];
  const meetings = Array.isArray(project.meetings) ? project.meetings as unknown[] : [];
  const bugs = Array.isArray(project.bugs) ? project.bugs as unknown[] : [];

  const totalHours = updateEntries.reduce((sum: number, entry) => sum + (Number((entry as Record<string, unknown>)['totalHours'] ?? 0)), 0);
  const totalLogs = updateEntries.length;
  const totalDeployments = deployments.length;
  const totalPrompts = prompts.length;
  const totalReferences = references.length;
  const totalMeetings = meetings.length;
  const openBugs = bugs.filter((b) => ((b as Record<string, unknown>)['status']) === "OPEN").length;

  const successfulDeploys = deployments.filter((d) => {
    const st = (d as Record<string, unknown>)['status'];
    return st === "SUCCESS" || st === "COMPLETED";
  }).length;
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
  const projectName = safeString(project['name']).replace(/\s+/g, "_");
  a.download = `${projectName}_master_export.json`;
  a.click();
  URL.revokeObjectURL(url);
}

export function exportSingleProjectCSV(project: Record<string, unknown>) {
  const lines: string[] = [];
  lines.push(`=============================================================================`);
  lines.push(`MASTER EXPORT: ${safeString(project['name']).toUpperCase()}`);
  lines.push(`=============================================================================`);
  lines.push(`Exported on: ${new Date().toLocaleString()}`);
  lines.push("");

  // Section 1: Overview
  lines.push("--- PROJECT OVERVIEW & ARCHITECTURE ---");
  lines.push(`Project Name,"${safeString(project['name']).replace(/"/g, '""')}"`);
  lines.push(`Description,"${safeString(project['description']).replace(/"/g, '""')}"`);
  lines.push(`Status,${safeString(project['status'])}`);
  lines.push(`Progress,${safeString(project['progress'])}%`);
  
  let stack: string[] = [];
  try {
    const rawStack = project['stack'];
    stack = typeof rawStack === "string" ? JSON.parse(rawStack) : (Array.isArray(rawStack) ? rawStack as string[] : []);
  } catch {
    stack = [];
  }
  lines.push(`Tech Stack Layers,"${stack.join(", ")}"`);
  lines.push(`Repository URL,${project.repoUrl || "N/A"}`);
  lines.push(`Live App URL,${project.liveUrl || "N/A"}`);
  lines.push("");

  // Section 2: Analytics
  const updateEntriesArr = Array.isArray(project['updateEntries']) ? project['updateEntries'] as unknown[] : [];
  const deploymentsArr = Array.isArray(project['deployments']) ? project['deployments'] as unknown[] : [];
  const promptsArr = Array.isArray(project['prompts']) ? project['prompts'] as unknown[] : [];
  const referencesArr = Array.isArray(project['references']) ? project['references'] as unknown[] : [];
  const meetingsArr = Array.isArray(project['meetings']) ? project['meetings'] as unknown[] : [];
  const bugsArr = Array.isArray(project['bugs']) ? project['bugs'] as unknown[] : [];

  const totalHours = updateEntriesArr.reduce((sum: number, entry) => sum + Number((entry as Record<string, unknown>)['totalHours'] ?? 0), 0);
  const totalLogs = updateEntriesArr.length;
  const totalDeployments = deploymentsArr.length;
  const totalPrompts = promptsArr.length;
  const totalReferences = referencesArr.length;
  const totalMeetings = meetingsArr.length;
  const openBugs = bugsArr.filter((b) => ((b as Record<string, unknown>)['status']) === "OPEN").length;
  const successfulDeploys = deploymentsArr.filter((d) => {
    const st = (d as Record<string, unknown>)['status'];
    return st === "SUCCESS" || st === "COMPLETED";
  }).length;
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
  if (updateEntriesArr.length > 0) {
    updateEntriesArr.forEach((logItem) => {
      const log = logItem as Record<string, unknown>;
      const feat = (String(log['featureName'] ?? log['moduleName'] ?? "")).replace(/"/g, '""');
      const desc = (String(log['description'] ?? "")).replace(/"/g, '""');
      const tried = (String(log['whatWasTried'] ?? "")).replace(/"/g, '""');
      const issue = (String(log['issueFaced'] ?? "")).replace(/"/g, '""');
      const root = (String(log['rootCause'] ?? "")).replace(/"/g, '""');
      const sol = (String(log['solutionApplied'] ?? "")).replace(/"/g, '""');
      const prompt = (String(log['aiPromptUsed'] ?? "")).replace(/"/g, '""');
      const db = (String(log['dbChanges'] ?? "")).replace(/"/g, '""');
      const api = (String(log['apiChanges'] ?? "")).replace(/"/g, '""');
      const ui = (String(log['uiChanges'] ?? "")).replace(/"/g, '""');
      lines.push(`"${log['date'] ? new Date(String(log['date'])).toLocaleDateString() : "N/A"}",${String(log['version'] ?? "v1.0")},"${String(log['moduleName'] ?? "N/A").replace(/"/g, '""')}","${feat}",${String(log['taskType'] ?? "FEATURE")},${String(log['status'] ?? "IN_PROGRESS")},${Number(log['totalHours'] ?? 0)},${log['wasSuccessful'] ? "Yes" : "No"},${log['wasReverted'] ? "Yes" : "No"},"${desc}","${tried}","${issue}","${root}","${sol}","${prompt}","${db}","${api}","${ui}"`);
    });
  } else {
    lines.push("No logs recorded.");
  }
  lines.push("");

  // Section 4: AI Prompts
  lines.push("--- AI PROMPT BANK ---");
  lines.push("Title,Category,Model,Stars,Use Count,Content");
  if (promptsArr.length > 0) {
    promptsArr.forEach((pItem) => {
      const p = pItem as Record<string, unknown>;
      const title = String(p['title'] ?? "").replace(/"/g, '""');
      const content = String(p['content'] ?? "").replace(/"/g, '""');
      lines.push(`"${title}",${String(p['category'] ?? "GENERAL")},${String(p['model'] ?? "GPT4O")},${Number(p['stars'] ?? 0)},${Number(p['useCount'] ?? 0)},"${content}"`);
    });
  } else {
    lines.push("No prompts saved.");
  }
  lines.push("");

  // Section 5: References
  lines.push("--- REFERENCES ---");
  lines.push("Title,Type,URL,Description,Notes");
  if (referencesArr.length > 0) {
    referencesArr.forEach((rItem) => {
      const r = rItem as Record<string, unknown>;
      const title = String(r['title'] ?? "").replace(/"/g, '""');
      const desc = String(r['description'] ?? "").replace(/"/g, '""');
      const notes = String(r['notes'] ?? "").replace(/"/g, '""');
      lines.push(`"${title}",${String(r['type'] ?? "DOCS")},${String(r['url'] ?? "N/A")},"${desc}","${notes}"`);
    });
  } else {
    lines.push("No references added.");
  }
  lines.push("");

  // Section 6: Version History
  lines.push("--- VERSION HISTORY ---");
  lines.push("Version,Label,Stable,Reverted,Description,Changes,Why Changed");
  const projectVersionsArr = Array.isArray(project['projectVersions']) ? project['projectVersions'] as unknown[] : [];
  if (projectVersionsArr.length > 0) {
    projectVersionsArr.forEach((vItem) => {
      const v = vItem as Record<string, unknown>;
      const desc = String(v['description'] ?? "").replace(/"/g, '""');
      const changes = String(v['changes'] ?? "").replace(/"/g, '""');
      const why = String(v['whyChanged'] ?? "").replace(/"/g, '""');
      lines.push(`${String(v['version'] ?? "")},${String(v['label'] ?? "STABLE")},${v['isStable'] ? "Yes" : "No"},${v['isReverted'] ? "Yes" : "No"},"${desc}","${changes}","${why}"`);
    });
  } else {
    lines.push("No version history logged.");
  }
  lines.push("");

  // Section 7: Deployments
  lines.push("--- DEPLOYMENTS ---");
  lines.push("Version,Environment,Status,Platform,Branch,Commit SHA,Duration (sec),Live URL,Date");
  if (deploymentsArr.length > 0) {
    deploymentsArr.forEach((dItem) => {
      const d = dItem as Record<string, unknown>;
      lines.push(`${String(d['version'] ?? "N/A")},${String(d['environment'] ?? "N/A")},${String(d['status'] ?? "N/A")},${String(d['platform'] ?? "N/A")},${String(d['branch'] ?? "N/A")},${String(d['sha'] ?? "N/A")},${String(d['duration'] ?? "N/A")},${String(d['liveUrl'] ?? "N/A")},"${d['createdAt'] ? new Date(String(d['createdAt'])).toLocaleDateString() : "N/A"}"`);
    });
  } else {
    lines.push("No deployments recorded.");
  }

  const csvContent = lines.join("\n");
  const blob = new Blob([csvContent], { type: "text/csv;charset=utf-8;" });
  const url = URL.createObjectURL(blob);
  const a = document.createElement("a");
  a.href = url;
  const projectNameCsv = safeString(project['name']).replace(/\s+/g, "_");
  a.download = `${projectNameCsv}_master_export.csv`;
  a.click();
  URL.revokeObjectURL(url);
}

export function exportSingleProjectPDF(project: Record<string, unknown>) {
  const doc = new jsPDF();
  let y = 15;

  // Title
  doc.setFontSize(22);
  doc.setTextColor(37, 99, 235); // Lucide style blue
  doc.setFont("helvetica", "bold");
  doc.text(safeString(project['name']), 14, y);
  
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
  
  const desc = safeString(project['description']) || "No description provided.";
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
    ["Status", safeString(project['status'])],
    ["Progress", `${safeString(project['progress'])}%`],
    ["Tech Stack Layers", stack.join(", ") || "N/A"],
    ["Repository", safeString(project['repoUrl']) || "N/A"],
    ["Live Site URL", safeString(project['liveUrl']) || "N/A"],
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

  const last1 = ((doc as unknown) as { lastAutoTable?: { finalY?: number } }).lastAutoTable;
  y = (last1?.finalY ?? y) + 12;

  // SECTION 2: ANALYTICS SUMMARY
  if (y > 220) { doc.addPage(); y = 15; }
  doc.setFontSize(14);
  doc.setTextColor(15, 23, 42);
  doc.setFont("helvetica", "bold");
  doc.text("2. Development & Project Analytics", 14, y);
  y += 6;

  const updateEntriesArrPdf = Array.isArray(project['updateEntries']) ? project['updateEntries'] as unknown[] : [];
  const deploymentsArrPdf = Array.isArray(project['deployments']) ? project['deployments'] as unknown[] : [];
  const promptsArrPdf = Array.isArray(project['prompts']) ? project['prompts'] as unknown[] : [];
  const referencesArrPdf = Array.isArray(project['references']) ? project['references'] as unknown[] : [];
  const meetingsArrPdf = Array.isArray(project['meetings']) ? project['meetings'] as unknown[] : [];
  const bugsArrPdf = Array.isArray(project['bugs']) ? project['bugs'] as unknown[] : [];

  const totalHours = updateEntriesArrPdf.reduce((sum: number, entry) => sum + Number((entry as Record<string, unknown>)['totalHours'] ?? 0), 0);
  const totalLogs = updateEntriesArrPdf.length;
  const totalDeployments = deploymentsArrPdf.length;
  const totalPrompts = promptsArrPdf.length;
  const totalReferences = referencesArrPdf.length;
  const totalMeetings = meetingsArrPdf.length;
  const openBugs = bugsArrPdf.filter((b) => ((b as Record<string, unknown>)['status']) === "OPEN").length;
  const successfulDeploys = deploymentsArrPdf.filter((d) => {
    const st = (d as Record<string, unknown>)['status'];
    return st === "SUCCESS" || st === "COMPLETED";
  }).length;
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

  const last2 = ((doc as unknown) as { lastAutoTable?: { finalY?: number } }).lastAutoTable;
  y = (last2?.finalY ?? y) + 12;

  // SECTION 3: ENGINEERING LOGS
  if (y > 220) { doc.addPage(); y = 15; }
  doc.setFontSize(14);
  doc.setTextColor(15, 23, 42);
  doc.setFont("helvetica", "bold");
  doc.text("3. Engineering Logs (NEW)", 14, y);
  y += 6;

  if (updateEntriesArrPdf.length > 0) {
    const logHeaders = ["Date", "Version", "Module/Feature", "Type", "Status", "Hours", "Success"];
    const logRows = updateEntriesArrPdf.map((logItem) => {
      const log = logItem as Record<string, unknown>;
      return [
        log['date'] ? new Date(String(log['date'])).toLocaleDateString() : "N/A",
        String(log['version'] ?? "v1.0"),
        String(log['featureName'] ?? log['moduleName'] ?? "N/A"),
        String(log['taskType'] ?? "N/A"),
        String(log['status'] ?? "N/A"),
        `${Number(log['totalHours'] ?? 0)}h`,
        log['wasSuccessful'] ? "Success" : "Failed",
      ];
    });

    autoTable(doc, {
      startY: y,
      head: [logHeaders],
      body: logRows,
      theme: "grid",
      headStyles: { fillColor: [16, 185, 129] },
      margin: { left: 14, right: 14 },
      styles: { fontSize: 8.5 },
    });
    const last3 = ((doc as unknown) as { lastAutoTable?: { finalY?: number } }).lastAutoTable;
    y = (last3?.finalY ?? y) + 12;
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

  if (promptsArrPdf.length > 0) {
    const promptHeaders = ["Title", "Category", "AI Model", "Stars", "Use Count"];
    const promptRows = promptsArrPdf.map((pItem) => {
      const p = pItem as Record<string, unknown>;
      return [
        safeString(p['title']) || "N/A",
        safeString(p['category']) || "N/A",
        safeString(p['model']) || "N/A",
        `${Number(p['stars'] ?? 0)} *`,
        `${Number(p['useCount'] ?? 0)}x`,
      ];
    });

    autoTable(doc, {
      startY: y,
      head: [promptHeaders],
      body: promptRows,
      theme: "grid",
      headStyles: { fillColor: [124, 58, 237] },
      margin: { left: 14, right: 14 },
      styles: { fontSize: 8.5 },
    });
    const last4 = ((doc as unknown) as { lastAutoTable?: { finalY?: number } }).lastAutoTable;
    y = (last4?.finalY ?? y) + 12;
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

  if (referencesArrPdf.length > 0) {
    const refHeaders = ["Title", "Category", "URL", "Helpful"];
    const refRows = referencesArrPdf.map((rItem) => {
      const ref = rItem as Record<string, unknown>;
      return [
        safeString(ref['title']) || "N/A",
        safeString(ref['type']) || "N/A",
        safeString(ref['url']) || "N/A",
        ref['wasHelpful'] ? "Yes" : "No",
      ];
    });

    autoTable(doc, {
      startY: y,
      head: [refHeaders],
      body: refRows,
      theme: "grid",
      headStyles: { fillColor: [249, 115, 22] },
      margin: { left: 14, right: 14 },
      styles: { fontSize: 8.5 },
    });
    const last5 = ((doc as unknown) as { lastAutoTable?: { finalY?: number } }).lastAutoTable;
    y = (last5?.finalY ?? y) + 12;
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

  const projectVersionsArrPdf = Array.isArray(project['projectVersions']) ? project['projectVersions'] as unknown[] : [];
  if (projectVersionsArrPdf.length > 0) {
    const verHeaders = ["Version", "Label", "Stable", "Reverted", "Date"];
    const verRows = projectVersionsArrPdf.map((vItem) => {
      const v = vItem as Record<string, unknown>;
      return [
        safeString(v['version']) || "N/A",
        safeString(v['label']) || "STABLE",
        v['isStable'] ? "Yes" : "No",
        v['isReverted'] ? "Yes" : "No",
        v['createdAt'] ? new Date(String(v['createdAt'])).toLocaleDateString() : "N/A",
      ];
    });

    autoTable(doc, {
      startY: y,
      head: [verHeaders],
      body: verRows,
      theme: "grid",
      headStyles: { fillColor: [139, 92, 246] },
      margin: { left: 14, right: 14 },
      styles: { fontSize: 8.5 },
    });
    const last6 = ((doc as unknown) as { lastAutoTable?: { finalY?: number } }).lastAutoTable;
    y = (last6?.finalY ?? y) + 12;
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

  if (deploymentsArrPdf.length > 0) {
    const depHeaders = ["Version", "Environment", "Platform", "Branch", "Status", "Date"];
    const depRows = deploymentsArrPdf.map((dItem) => {
      const dep = dItem as Record<string, unknown>;
      return [
        safeString(dep['version']) || "N/A",
        safeString(dep['environment']) || "N/A",
        safeString(dep['platform']) || "N/A",
        safeString(dep['branch']) || "N/A",
        safeString(dep['status']) || "N/A",
        dep['createdAt'] ? new Date(String(dep['createdAt'])).toLocaleDateString() : "N/A",
      ];
    });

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

  doc.save(`${safeString(project['name']).replace(/\s+/g, "_")}_master_export.pdf`);
}
