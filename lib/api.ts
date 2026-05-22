const BASE = process.env.NEXT_PUBLIC_API_URL ?? "http://localhost:4000/api/v1";

// ─── Token helpers ────────────────────────────────────────────────────────────

export const token = {
  get:    () => (typeof window !== "undefined" ? localStorage.getItem("access_token") : null),
  set:    (t: string) => localStorage.setItem("access_token", t),
  clear:  () => { localStorage.removeItem("access_token"); localStorage.removeItem("refresh_token"); },
  getRef: () => localStorage.getItem("refresh_token"),
  setRef: (t: string) => localStorage.setItem("refresh_token", t),
};

// ─── Core fetch wrapper ───────────────────────────────────────────────────────

type ApiResponse<T> = { data: T; meta?: { total: number; page: number; limit: number; pages: number } };

async function request<T>(
  path: string,
  options: RequestInit = {},
): Promise<T> {
  const headers: Record<string, string> = {
    "Content-Type": "application/json",
    ...(options.headers as Record<string, string>),
  };

  const tok = token.get();
  if (tok) headers["Authorization"] = `Bearer ${tok}`;

  const res = await fetch(`${BASE}${path}`, { ...options, headers });

  if (res.status === 401) {
    // Try refresh
    const refreshed = await tryRefresh();
    if (refreshed) {
      headers["Authorization"] = `Bearer ${token.get()}`;
      const retry = await fetch(`${BASE}${path}`, { ...options, headers });
      if (!retry.ok) throw new Error("Session expired");
      return retry.json();
    }
    token.clear();
    if (typeof window !== "undefined") window.location.href = "/login";
    throw new Error("Unauthorized");
  }

  if (!res.ok) {
    const errJson = await res.json().catch(() => null);
    const errMsg = errJson && typeof errJson === "object" && "error" in errJson
      ? (errJson as { error?: string }).error
      : res.statusText;
    throw new Error(errMsg ?? "Request failed");
  }

  if (res.status === 204) return undefined as T;
  return res.json();
}

async function tryRefresh(): Promise<boolean> {
  const ref = token.getRef();
  if (!ref) return false;
  try {
    const res = await fetch(`${BASE}/auth/refresh`, {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ refreshToken: ref }),
    });
    if (!res.ok) return false;
    const data = await res.json();
    token.set(data.accessToken);
    token.setRef(data.refreshToken);
    return true;
  } catch { return false; }
}

// ─── Typed API methods ────────────────────────────────────────────────────────

// AUTH
export const authApi = {
  register: (body: { email: string; name: string; password: string }) =>
    request<{ user: User; accessToken: string; refreshToken: string }>("/auth/register", {
      method: "POST", body: JSON.stringify(body),
    }),
  login: (body: { email: string; password: string }) =>
    request<{ user: User; accessToken: string; refreshToken: string }>("/auth/login", {
      method: "POST", body: JSON.stringify(body),
    }),
  logout: () =>
    request("/auth/logout", { method: "POST", body: JSON.stringify({ refreshToken: token.getRef() }) }),
  me: () => request<{ user: User }>("/auth/me"),
  users: () => request<{ data: User[] }>("/auth/users"),
  updateProfile: (body: { name?: string; password?: string }) =>
    request<{ user: User }>("/auth/profile", {
      method: "PATCH", body: JSON.stringify(body),
    }),
};

// PROJECTS
export const projectsApi = {
  list:       (p?: Record<string, string>) => request<ApiResponse<Project[]>>("/projects" + buildQuery(p)),
  create:     (body: Partial<Project>)     => request<ApiResponse<Project>>("/projects", { method: "POST", body: JSON.stringify(body) }),
  getById:    (id: string)                 => request<ApiResponse<Project>>(`/projects/${id}`),
  update:     (id: string, b: Partial<Project>) => request<ApiResponse<Project>>(`/projects/${id}`, { method: "PUT", body: JSON.stringify(b) }),
  archive:    (id: string)                 => request(`/projects/${id}`, { method: "DELETE" }),
  toggleStar: (id: string)                 => request<ApiResponse<{ id: string; isStarred: boolean }>>(`/projects/${id}/star`, { method: "PATCH" }),
};

// PROMPTS
export const promptsApi = {
  list:      (p?: Record<string, string>) => request<ApiResponse<Prompt[]>>("/prompts" + buildQuery(p)),
  create:    (body: Partial<Prompt>)      => request<ApiResponse<Prompt>>("/prompts", { method: "POST", body: JSON.stringify(body) }),
  update:    (id: string, b: Partial<Prompt>) => request<ApiResponse<Prompt>>(`/prompts/${id}`, { method: "PUT", body: JSON.stringify(b) }),
  remove:    (id: string)                 => request(`/prompts/${id}`, { method: "DELETE" }),
  recordUse: (id: string)                 => request(`/prompts/${id}/use`, { method: "POST" }),
};

// MEETINGS
export const meetingsApi = {
  list:      (p?: Record<string, string>)  => request<ApiResponse<Meeting[]>>("/meetings" + buildQuery(p)),
  create:    (body: Partial<Meeting>)       => request<ApiResponse<Meeting>>("/meetings", { method: "POST", body: JSON.stringify(body) }),
  update:    (id: string, b: Partial<Meeting>) => request<ApiResponse<Meeting>>(`/meetings/${id}`, { method: "PUT", body: JSON.stringify(b) }),
  remove:    (id: string)                   => request(`/meetings/${id}`, { method: "DELETE" }),
  toggleItem:(id: string, itemId: string, isDone: boolean) =>
    request(`/meetings/${id}/action-items/${itemId}`, { method: "PATCH", body: JSON.stringify({ isDone }) }),
  getShares: (id: string)                   => request<{ data: Record<string, unknown>[] }>(`/meetings/${id}/shares`),
  addShare:  (id: string, userId: string, accessLevel: string) =>
    request<{ data: unknown }>(`/meetings/${id}/shares`, { method: "POST", body: JSON.stringify({ userId, accessLevel }) }),
};

// DEPLOYMENTS
export const deploymentsApi = {
  list:   (p?: Record<string, string>)  => request<ApiResponse<Deployment[]>>("/deployments" + buildQuery(p)),
  create: (body: Partial<Deployment>)   => request<ApiResponse<Deployment>>("/deployments", { method: "POST", body: JSON.stringify(body) }),
};

// ANALYTICS
export const analyticsApi = {
  summary:     ()              => request<{ data: AnalyticsSummary }>("/analytics/summary"),
  activity:    (days = 7)      => request<{ data: ActivityDay[] }>(`/analytics/activity?days=${days}`),
  aiUsage:     (months = 5)    => request<{ data: AiUsageMonth[] }>(`/analytics/ai-usage?months=${months}`),
  projects:    ()              => request<{ data: StatusCount[] }>("/analytics/projects"),
  deployments: ()              => request<{ data: StatusCount[] }>("/analytics/deployments"),
};

// ACTIVITY FEED
export const activityApi = {
  feed: (limit = 30) => request<{ data: ActivityLog[] }>(`/activity?limit=${limit}`),
};

// ENGINEERING LOG (Update Entries)
export const updateEntriesApi = {
  list:   (p?: Record<string, string>) => request<{ data: UpdateEntry[]; meta: unknown }>("/update-entries" + buildQuery(p)),
  get:    (id: string)                 => request<{ data: UpdateEntry }>(`/update-entries/${id}`),
  create: (body: Partial<UpdateEntry>) => request<{ data: UpdateEntry }>("/update-entries", { method: "POST", body: JSON.stringify(body) }),
  update: (id: string, b: Partial<UpdateEntry>) => request<{ data: UpdateEntry }>(`/update-entries/${id}`, { method: "PATCH", body: JSON.stringify(b) }),
  remove: (id: string)                 => request(`/update-entries/${id}`, { method: "DELETE" }),
};

// VERSION HISTORY
export const versionsApi = {
  list:   (p?: Record<string, string>)        => request<{ data: ProjectVersion[] }>("/versions" + buildQuery(p)),
  create: (body: Partial<ProjectVersion>)     => request<{ data: ProjectVersion }>("/versions", { method: "POST", body: JSON.stringify(body) }),
  update: (id: string, b: Partial<ProjectVersion>) => request<{ data: ProjectVersion }>(`/versions/${id}`, { method: "PATCH", body: JSON.stringify(b) }),
  remove: (id: string)                        => request(`/versions/${id}`, { method: "DELETE" }),
};

// REFERENCES
export const referencesApi = {
  list:   (p?: Record<string, string>)       => request<{ data: Reference[] }>("/references" + buildQuery(p)),
  create: (body: Partial<Reference>)         => request<{ data: Reference }>("/references", { method: "POST", body: JSON.stringify(body) }),
  update: (id: string, b: Partial<Reference>) => request<{ data: Reference }>(`/references/${id}`, { method: "PATCH", body: JSON.stringify(b) }),
  remove: (id: string)                       => request(`/references/${id}`, { method: "DELETE" }),
};

// ADMIN
export const adminApi = {
  users:      ()                            => request<{ data: User[] }>("/admin/users"),
  userDetail: (id: string)                  => request<{ data: User }>(`/admin/users/${id}`),
  updateUser: (id: string, b: Partial<User>) => request<{ data: User }>(`/admin/users/${id}`, { method: "PATCH", body: JSON.stringify(b) }),
  stats:      ()                            => request<{ data: AdminStats }>("/admin/stats"),
};

// COLLABORATION CONNECTIONS
export const connectionsApi = {
  list:   () => request<{ data: SharedConnection[] }>("/connections"),
  create: (body: Partial<SharedConnection>) => request<{ data: SharedConnection }>("/connections", { method: "POST", body: JSON.stringify(body) }),
  remove: (id: string) => request(`/connections/${id}`, { method: "DELETE" }),
};

// ─── Generic fetch helper (for pages that need ad-hoc calls) ─────────────────
export async function api(path: string, options: RequestInit = {}): Promise<unknown> {
  const headers: Record<string, string> = {
    "Content-Type": "application/json",
    ...(options.headers as Record<string, string>),
  };
  const tok = typeof window !== "undefined" ? localStorage.getItem("access_token") : null;
  if (tok) headers["Authorization"] = `Bearer ${tok}`;

  const BASE_URL = process.env.NEXT_PUBLIC_API_URL ?? "http://localhost:4000/api/v1";
  const res = await fetch(`${BASE_URL}${path}`, { ...options, headers });
  if (!res.ok) {
    const errJson = await res.json().catch(() => null);
    const errMsg = errJson && typeof errJson === "object" && "error" in errJson
      ? (errJson as { error?: string }).error
      : res.statusText;
    throw new Error(errMsg ?? "Request failed");
  }
  if (res.status === 204) return {};
  return res.json();
}

// ─── Helper ───────────────────────────────────────────────────────────────────

function buildQuery(params?: Record<string, string>): string {
  if (!params) return "";
  const q = new URLSearchParams(
    Object.fromEntries(Object.entries(params).filter(([, v]) => v !== undefined && v !== ""))
  ).toString();
  return q ? `?${q}` : "";
}

// ─── Types ────────────────────────────────────────────────────────────────────

export interface User {
  id: string; email: string; name: string; role: string;
  avatarUrl?: string; createdAt: string; lastLoginAt?: string;
}

export interface Project {
  id: string; name: string; description?: string;
  stack: string; // JSON string from SQLite
  status: string; progress: number; repoUrl?: string; liveUrl?: string;
  ownerId: string; isStarred: boolean; isArchived: boolean;
  createdAt: string; updatedAt: string; archivedAt?: string;
  _count?: { deployments: number; bugs: number };
}

export interface Prompt {
  id: string; title: string; content: string; category: string;
  model: string; tags: string; stars: number; useCount: number;
  projectId?: string; authorId: string; isPublic: boolean;
  createdAt: string; updatedAt: string;
  project?: { id: string; name: string };
}

export interface Meeting {
  id: string; title: string; date: string; duration: number;
  type: string; notes?: string; projectId?: string; creatorId: string;
  attendees: string; decisions: string; // JSON strings
  createdAt: string; updatedAt: string;
  actionItems: ActionItem[];
  project?: { id: string; name: string };
}

export interface ActionItem {
  id: string; text: string; isDone: boolean;
  owner?: string; dueDate?: string; completedAt?: string;
  meetingId: string;
}

export interface Deployment {
  id: string; projectId: string; deployedBy: string;
  environment: string; status: string; platform: string;
  branch: string; sha: string; notes?: string;
  duration?: number; logUrl?: string; liveUrl?: string;
  createdAt: string; updatedAt: string;
  project?: { id: string; name: string };
}

export interface ActivityLog {
  id: string; userId: string; projectId?: string;
  type: string; message: string; metadata?: string;
  createdAt: string;
  project?: { id: string; name: string };
  user?: { id: string; name: string; role: string; avatarUrl?: string };
}

export interface AnalyticsSummary {
  totalProjects: number; activeProjects: number;
  totalPrompts: number; totalMeetings: number;
  totalDeployments: number; successDeployments: number; deploySuccessRate: number;
  openBugs: number; resolvedBugs: number; bugResolutionRate: number;
}

export interface ActivityDay {
  date: string; deploy?: number; prompt_saved?: number;
  meeting_logged?: number; project_created?: number;
}

export interface AiUsageMonth {
  month: string;
  GPT4O?: number; GPT4?: number; CLAUDE_35_SONNET?: number;
  CLAUDE_3_OPUS?: number; GEMINI_15_PRO?: number; GEMINI_10_PRO?: number; LLAMA3?: number;
}

export interface StatusCount { status: string; count: number; }

export interface UpdateEntry {
  id: string; projectId: string; userId: string;
  version: string; date: string;
  startTime?: string; endTime?: string; totalHours: number;
  developerName?: string; moduleName?: string; featureName?: string;
  taskType: string; status: string;
  description?: string; whatWasTried?: string; issueFaced?: string;
  rootCause?: string; solutionApplied?: string;
  wasSuccessful: boolean; wasReverted: boolean;
  aiPromptUsed?: string; referencesTaken?: string; codeReferences?: string;
  filesChanged?: string; dbChanges?: string; apiChanges?: string; uiChanges?: string;
  deploymentImpact?: string; testingNotes?: string; performanceNotes?: string;
  nextSteps?: string; developerNotes?: string;
  createdAt: string; updatedAt: string;
  project?: { id: string; name: string };
  user?: { id: string; name: string };
}

export interface ProjectVersion {
  id: string; projectId: string; createdBy: string;
  version: string; label: string; description?: string;
  changes?: string; whyChanged?: string; whatFailed?: string; whyRolledBack?: string;
  isStable: boolean; isReverted: boolean;
  createdAt: string; updatedAt: string;
  project?: { id: string; name: string };
  creator?: { id: string; name: string };
}

export interface Reference {
  id: string; projectId?: string; addedBy: string;
  title: string; url?: string; type: string;
  description?: string; notes?: string;
  tags: string | string[]; wasHelpful: boolean;
  createdAt: string; updatedAt: string;
  project?: { id: string; name: string };
}

export interface AdminStats {
  totalUsers: number; totalProjects: number; totalPrompts: number;
  totalMeetings: number; totalDeployments: number; totalUpdateEntries: number;
  totalVersions: number; totalReferences: number;
}

export interface SharedConnection {
  id: string;
  senderName: string;
  senderRole: string;
  targetUserId: string;
  targetUserName: string;
  targetUserRole: string;
  projectId: string;
  projectName: string;
  sharedModules: string[];
  createdAt: string;
}
