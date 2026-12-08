import { buildDependencyRecords } from "../data/workspaces/helpers.ts";
import type {
  ApprovalRecord,
  ApprovalTier,
  BlockEventRecord,
  Department,
  Project,
  Task,
  TaskPriority,
  TaskStatus,
  TeamMember,
  WorkspaceDataset,
} from "../domain/types.ts";

export interface ImportMeta {
  readonly agencyName: string;
  readonly city?: string;
  readonly tagline?: string;
}

export interface ImportResult {
  readonly ok: true;
  readonly workspace: WorkspaceDataset;
  readonly warnings: readonly string[];
}

export interface ImportError {
  readonly ok: false;
  readonly error: string;
}

export type ParseImportOutcome = ImportResult | ImportError;

export const MAX_IMPORT_TASKS = 500;
export const MAX_HOURS_PER_TASK = 10_000;

function sanitizeText(raw: string | undefined, maxLen = 160): string {
  if (!raw) return "";
  return raw
    .replace(/[\u0000-\u001F\u007F]+/g, " ")
    .replace(/\s+/g, " ")
    .trim()
    .slice(0, maxLen);
}

function clampHours(
  raw: unknown,
  label: string,
  rowNum: number,
  warnings: string[]
): number {
  if (raw === undefined || raw === null || raw === "") return 0;
  const num = typeof raw === "number" ? raw : Number(String(raw).trim());
  if (!Number.isFinite(num)) {
    warnings.push(`Row ${rowNum}: invalid ${label} reset to 0h.`);
    return 0;
  }
  if (num < 0) {
    warnings.push(`Row ${rowNum}: negative ${label} (${num}h) clamped to 0h.`);
    return 0;
  }
  if (num > MAX_HOURS_PER_TASK) {
    warnings.push(
      `Row ${rowNum}: ${label} (${num}h) capped at ${MAX_HOURS_PER_TASK}h.`
    );
    return MAX_HOURS_PER_TASK;
  }
  return Math.round(num * 10) / 10;
}

/**
 * Deterministically removes back-edges that would form a cycle in task dependencies
 * so downstream graph layout and cascade traversals remain guaranteed DAGs.
 */
function breakDependencyCycles(tasks: Task[], warnings: string[]): Task[] {
  const depsById = new Map<string, string[]>();
  for (const t of tasks) {
    depsById.set(t.id, [...t.dependsOnTaskIds]);
  }

  const state = new Map<string, "visiting" | "visited">();

  const dfs = (nodeId: string) => {
    state.set(nodeId, "visiting");
    const deps = depsById.get(nodeId) ?? [];
    const kept: string[] = [];

    for (const depId of deps) {
      if (!depsById.has(depId)) continue;
      const depState = state.get(depId);
      if (depState === "visiting") {
        warnings.push(
          `Removed circular dependency (${nodeId} → ${depId}) to keep workflow acyclic.`
        );
        continue;
      }
      kept.push(depId);
      if (!depState) {
        dfs(depId);
      }
    }

    depsById.set(nodeId, kept);
    state.set(nodeId, "visited");
  };

  for (const t of tasks) {
    if (!state.has(t.id)) {
      dfs(t.id);
    }
  }

  return tasks.map((t) => ({
    ...t,
    dependsOnTaskIds: depsById.get(t.id) ?? [],
  }));
}

export const SAMPLE_CSV_TEMPLATE = `task_id,project,client,title,status,priority,assignee,role,approver,approval_tier,blocked_hours,approval_wait_hours,depends_on,due_date
T-1,Festive Launch,Aarohi Foods,Master visual concept,waiting_approval,critical,Aarav Mehta,Senior Designer,Rohan Deshmukh,strategic,28,32,,2026-12-15
T-2,Festive Launch,Aarohi Foods,Social ad resizes,waiting_approval,high,Neha Joshi,Visual Designer,Rohan Deshmukh,routine,22,26,,2026-12-16
T-3,Festive Launch,Aarohi Foods,Landing page build,blocked,critical,Rahul Gaikwad,Web Lead,,,20,0,T-1,2026-12-18
T-4,App Onboarding,FinSetu,UX copy edits,waiting_approval,high,Zoya Khan,Copywriter,Rohan Deshmukh,routine,18,24,,2026-12-17
T-5,App Onboarding,FinSetu,QA & launch pass,blocked,high,Anjali Nair,QA Specialist,,,12,0,T-4,2026-12-19`;

export const CAMPUS_ECOSYSTEM_CSV_TEMPLATE = `task_id,project,client,title,status,priority,assignee,role,approver,approval_tier,blocked_hours,approval_wait_hours,depends_on,due_date
C-1,Annual TechFest,Industry Partners,Sponsor MoU & budget sign-off,waiting_approval,critical,Siddharth Patil,Student Lead,Dr. Vivek Kulkarni (Founder & Dean),strategic,30,34,,2026-12-14
C-2,Annual TechFest,Campus Ops,Auditorium AV & safety permit,waiting_approval,high,Tanvi Deshpande,Ops Coordinator,Dr. Vivek Kulkarni (Founder & Dean),routine,24,26,,2026-12-15
C-3,Annual TechFest,Student Portal,Registration & team portal deploy,blocked,critical,Omkar Jadhav,Web Lead,,,20,0,C-1,2026-12-16
C-4,Robotics Incubation,AICTE Lab Grant,IoT sensor kit purchase order,waiting_approval,critical,Pranav Shinde,Hardware Lead,Dr. Vivek Kulkarni (Founder & Dean),routine,26,28,,2026-12-15
C-5,Robotics Incubation,AICTE Lab Grant,Prototype firmware integration,blocked,high,Riya Sawant,Embedded Lead,,,18,0,C-4,2026-12-18
C-6,Industry Capstone,AutoTech Pune,NDA & mentor allocation approval,waiting_approval,medium,Kunal Bhosale,Project Coordinator,Dr. Vivek Kulkarni (Founder & Dean),routine,16,19,,2026-12-19`;

export const SAMPLE_JSON_TEMPLATE = JSON.stringify(
  {
    agencyName: "Your Studio Name",
    city: "Mumbai",
    tasks: [
      {
        id: "T-1",
        project: "Festive Launch",
        client: "Aarohi Foods",
        title: "Master visual concept",
        status: "waiting_approval",
        priority: "critical",
        assignee: "Aarav Mehta",
        role: "Senior Designer",
        approver: "Rohan Deshmukh",
        approvalTier: "strategic",
        blockedHours: 28,
        approvalWaitHours: 32,
        dependsOn: [],
        dueDate: "2026-12-15",
      },
      {
        id: "T-2",
        project: "Festive Launch",
        client: "Aarohi Foods",
        title: "Landing page build",
        status: "blocked",
        priority: "critical",
        assignee: "Rahul Gaikwad",
        role: "Web Lead",
        blockedHours: 20,
        approvalWaitHours: 0,
        dependsOn: ["T-1"],
        dueDate: "2026-12-18",
      },
    ],
  },
  null,
  2
);

function slugify(value: string): string {
  return value
    .toLowerCase()
    .replace(/[^a-z0-9]+/g, "-")
    .replace(/^-|-$/g, "")
    .slice(0, 48);
}

function normalizeStatus(raw: string | undefined): TaskStatus {
  const val = (raw ?? "").trim().toLowerCase().replace(/[\s-]+/g, "_");
  if (val === "blocked" || val === "stalled") return "blocked";
  if (
    val === "waiting_approval" ||
    val === "pending_approval" ||
    val === "in_review" ||
    val === "review"
  ) {
    return "waiting_approval";
  }
  if (val === "completed" || val === "done" || val === "closed") {
    return "completed";
  }
  if (val === "queued" || val === "todo" || val === "backlog") return "queued";
  return "in_progress";
}

function normalizePriority(raw: string | undefined): TaskPriority {
  const val = (raw ?? "").trim().toLowerCase();
  if (val === "critical" || val === "urgent" || val === "p1") return "critical";
  if (val === "high" || val === "p2") return "high";
  if (val === "low" || val === "p4") return "low";
  return "medium";
}

function normalizeTier(raw: string | undefined): ApprovalTier {
  const val = (raw ?? "").trim().toLowerCase();
  if (val === "strategic") return "strategic";
  if (val === "legal" || val === "compliance") return "legal";
  if (val === "client_signoff" || val === "client") return "client_signoff";
  return "routine";
}

function inferDepartment(role: string): Department {
  const lower = role.toLowerCase();
  if (lower.includes("founder") || lower.includes("ceo") || lower.includes("director") || lower.includes("legal")) {
    return "Leadership";
  }
  if (lower.includes("pm") || lower.includes("project") || lower.includes("account")) {
    return "Project Management";
  }
  if (lower.includes("design") || lower.includes("brand") || lower.includes("motion") || lower.includes("art")) {
    return "Brand & Design";
  }
  if (lower.includes("copy") || lower.includes("content") || lower.includes("writer")) {
    return "Copy & Content";
  }
  if (lower.includes("dev") || lower.includes("web") || lower.includes("engineer") || lower.includes("qa")) {
    return "Web & Development";
  }
  return "Paid Media & Strategy";
}

/**
 * RFC-4180 compatible CSV line parser supporting quoted fields and escaped quotes.
 */
function parseCsvRows(csvText: string): string[][] {
  const rows: string[][] = [];
  let row: string[] = [];
  let cell = "";
  let inQuotes = false;

  for (let i = 0; i < csvText.length; i++) {
    const ch = csvText[i]!;
    const next = csvText[i + 1];

    if (inQuotes) {
      if (ch === '"' && next === '"') {
        cell += '"';
        i += 1;
      } else if (ch === '"') {
        inQuotes = false;
      } else {
        cell += ch;
      }
      continue;
    }

    if (ch === '"') {
      inQuotes = true;
    } else if (ch === ",") {
      row.push(cell.trim());
      cell = "";
    } else if (ch === "\r" && next === "\n") {
      row.push(cell.trim());
      if (row.some((c) => c.length > 0)) rows.push(row);
      row = [];
      cell = "";
      i += 1;
    } else if (ch === "\n") {
      row.push(cell.trim());
      if (row.some((c) => c.length > 0)) rows.push(row);
      row = [];
      cell = "";
    } else {
      cell += ch;
    }
  }

  row.push(cell.trim());
  if (row.some((c) => c.length > 0)) rows.push(row);
  return rows;
}

export interface SimpleTaskRow {
  readonly id?: string;
  readonly project: string;
  readonly client?: string;
  readonly title: string;
  readonly status?: string;
  readonly priority?: string;
  readonly assignee: string;
  readonly role?: string;
  readonly approver?: string;
  readonly approvalTier?: string;
  readonly approvalStage?: string;
  readonly blockedHours?: number;
  readonly approvalWaitHours?: number;
  readonly dependsOn?: readonly string[];
  readonly dueDate?: string;
}

/**
 * Converts normalized rows (from Manual Entry, CSV upload, or JSON/API import)
 * into a full, referentially valid WorkspaceDataset ready for all 5 engines.
 */
export function buildWorkspaceFromRows(
  rows: readonly SimpleTaskRow[],
  meta: ImportMeta
): ParseImportOutcome {
  const agencyName = sanitizeText(meta.agencyName, 120);
  if (agencyName.length < 2) {
    return { ok: false, error: "Please enter an agency or workspace name (at least 2 characters)." };
  }
  if (rows.length === 0) {
    return {
      ok: false,
      error: "Add or upload at least one task before creating your workspace.",
    };
  }
  if (rows.length > MAX_IMPORT_TASKS) {
    return {
      ok: false,
      error: `Import exceeds the ${MAX_IMPORT_TASKS}-task limit per workspace (${rows.length} rows provided).`,
    };
  }

  const warnings: string[] = [];
  const memberByKey = new Map<string, TeamMember>();
  const projectByKey = new Map<string, Project>();

  const ensureMember = (
    nameRaw: string,
    roleRaw?: string,
    isApprover = false
  ): TeamMember => {
    const name = sanitizeText(nameRaw, 80) || "Unassigned Member";
    const key = name.toLowerCase();
    const existing = memberByKey.get(key);
    if (existing) return existing;

    const role =
      sanitizeText(roleRaw, 80) ||
      (isApprover ? "Founder / Approver" : "Team Member");
    const lowerRole = role.toLowerCase();
    const authority = lowerRole.includes("founder") || lowerRole.includes("ceo")
      ? "founder"
      : lowerRole.includes("pm") || lowerRole.includes("project manager")
        ? "project_manager"
        : isApprover || lowerRole.includes("lead") || lowerRole.includes("director")
          ? "department_lead"
          : "none";

    const member: TeamMember = {
      id: `usr-mem-${slugify(name) || memberByKey.size + 1}`,
      name,
      role,
      department: inferDepartment(role),
      weeklyCapacityHours: 40,
      approvalAuthority: authority,
      backupMemberIds: [],
    };
    memberByKey.set(key, member);
    return member;
  };

  const ensureProject = (projectRaw: string, clientRaw?: string): Project => {
    const name = sanitizeText(projectRaw, 100) || "General Operations";
    const key = name.toLowerCase();
    const existing = projectByKey.get(key);
    if (existing) return existing;

    const project: Project = {
      id: `usr-prj-${slugify(name) || projectByKey.size + 1}`,
      name,
      client: sanitizeText(clientRaw, 100) || name,
      status: "on_track",
      dueDate: "2026-12-20",
      projectManagerId: "",
      category: "Client Engagement",
    };
    projectByKey.set(key, project);
    return project;
  };

  // First pass: assign unique deterministic task IDs and map raw IDs
  const rawTaskIdToCanonical = new Map<string, string>();
  const canonicalTaskIdsByRow: string[] = [];
  const usedCanonicalIds = new Set<string>();

  rows.forEach((r, idx) => {
    const rawId = sanitizeText(r.id, 40) || `T-${idx + 1}`;
    let candidate = `usr-tsk-${slugify(rawId) || idx + 1}`;
    if (usedCanonicalIds.has(candidate)) {
      candidate = `${candidate}-${idx + 1}`;
      warnings.push(
        `Row ${idx + 1}: duplicate task ID "${rawId}" renamed to unique ID.`
      );
    }
    usedCanonicalIds.add(candidate);
    canonicalTaskIdsByRow.push(candidate);
    if (!rawTaskIdToCanonical.has(rawId)) {
      rawTaskIdToCanonical.set(rawId, candidate);
    }
  });

  const referenceDate = new Date().toISOString().slice(0, 10);
  const rawTasks: Task[] = [];
  const approvals: ApprovalRecord[] = [];
  const events: BlockEventRecord[] = [];

  rows.forEach((row, idx) => {
    const title = sanitizeText(row.title, 180);
    if (!title) {
      warnings.push(`Row ${idx + 1} skipped because task title was empty.`);
      return;
    }

    const taskId = canonicalTaskIdsByRow[idx] ?? `usr-tsk-${idx + 1}`;
    const project = ensureProject(row.project, row.client);
    const assignee = ensureMember(row.assignee, row.role, false);
    const approverName = sanitizeText(row.approver, 80);
    const approver = approverName
      ? ensureMember(approverName, undefined, true)
      : null;

    const status = normalizeStatus(row.status);
    const priority = normalizePriority(row.priority);
    const blockedHours = clampHours(
      row.blockedHours,
      "blocked hours",
      idx + 1,
      warnings
    );
    const approvalWaitHours = clampHours(
      row.approvalWaitHours,
      "approval wait hours",
      idx + 1,
      warnings
    );
    const requiresApproval = Boolean(approver) || status === "waiting_approval";
    const approvalTier = requiresApproval
      ? normalizeTier(row.approvalTier)
      : null;
    const approvalStage = requiresApproval
      ? sanitizeText(row.approvalStage, 80) ||
        (approvalTier === "strategic"
          ? "Strategic Sign-Off"
          : approvalTier === "legal"
            ? "Legal & Compliance Review"
            : "Routine Approval")
      : null;

    const mappedDeps = (row.dependsOn ?? [])
      .map((d) => rawTaskIdToCanonical.get(sanitizeText(d, 40)))
      .filter((id): id is string => Boolean(id && id !== taskId));

    rawTasks.push({
      id: taskId,
      projectId: project.id,
      title,
      status,
      priority,
      dueDate: sanitizeText(row.dueDate, 24) || "2026-12-20",
      assigneeId: assignee.id,
      dependsOnTaskIds: Array.from(new Set(mappedDeps)),
      requiresApproval,
      approverId: approver?.id ?? null,
      approvalTier,
      approvalStage,
      estimatedHours: 8,
      blockedHours,
      approvalWaitHours,
      blockedReason:
        status === "blocked" || status === "waiting_approval"
          ? approver
            ? `Waiting on ${approver.name} (${approvalWaitHours || blockedHours}h)`
            : `Blocked (${blockedHours}h)`
          : null,
    });

    if (requiresApproval && approver) {
      approvals.push({
        id: `usr-apr-${idx + 1}`,
        taskId,
        projectId: project.id,
        approverId: approver.id,
        type: approvalTier ?? "routine",
        stage: approvalStage ?? "Approval Review",
        status: status === "waiting_approval" ? "pending" : "approved",
        requestedAt: `${referenceDate}T09:00:00Z`,
        decidedAt: status === "waiting_approval" ? null : `${referenceDate}T12:00:00Z`,
        waitHours: approvalWaitHours || blockedHours || 4,
      });
    }

    if (status === "blocked" || status === "waiting_approval") {
      events.push({
        id: `usr-evt-${idx + 1}`,
        taskId,
        projectId: project.id,
        stage: approvalStage ?? "Task Dependency",
        blockerId: approver?.id ?? null,
        startedAt: `${referenceDate}T08:00:00Z`,
        endedAt: null,
        durationHours: blockedHours || approvalWaitHours,
        reason: `Imported ${status.replace("_", " ")} task`,
      });
    }
  });

  if (rawTasks.length === 0) {
    return {
      ok: false,
      error: "No valid tasks were found. Make sure each row has a task title.",
    };
  }

  const tasks = breakDependencyCycles(rawTasks, warnings);

  const members = Array.from(memberByKey.values());
  const defaultPmId =
    members.find((m) => m.approvalAuthority === "project_manager")?.id ??
    members[0]!.id;

  const projects: Project[] = Array.from(projectByKey.values()).map((proj) => {
    const projectTasks = tasks.filter((t) => t.projectId === proj.id);
    const stalled = projectTasks.filter(
      (t) => t.status === "blocked" || t.status === "waiting_approval"
    ).length;
    return {
      ...proj,
      projectManagerId: defaultPmId,
      status: stalled >= 2 ? "delayed" : stalled === 1 ? "at_risk" : "on_track",
    };
  });

  const city = sanitizeText(meta.city, 80) || "Mumbai";
  const slug = `custom-${slugify(agencyName) || "workspace"}`;

  const workspace: WorkspaceDataset = {
    id: `ws-${slug}`,
    slug,
    name: agencyName,
    city,
    tagline: meta.tagline?.trim() || "Imported Agency Workspace",
    scenarioTag: "Your uploaded workspace",
    scenarioGuidance:
      "Viewing your own imported agency records. Every bottleneck, formula, and simulation reflects your uploaded data.",
    accentColor: "#0E5E6F",
    headcount: members.length,
    referenceDate,
    agencyId: `ws-${slug}`,
    agencyName,
    agencyType: `${meta.tagline?.trim() || "Agency Workspace"} · ${city}`,
    teamSize: members.length,
    reportingWindowLabel: `Imported Workspace · IST (${referenceDate})`,
    isDemo: false,
    dataLabel: "Live workspace",
    lastUpdatedIso: new Date().toISOString(),
    members,
    employees: members,
    projects,
    tasks,
    dependencies: buildDependencyRecords(tasks),
    approvals,
    events,
  };

  return { ok: true, workspace, warnings };
}

/**
 * Parses a CSV file exported from Excel, Asana, Jira, ClickUp, Linear, or our template.
 */
export function parseCsvToWorkspace(
  csvText: string,
  meta: ImportMeta
): ParseImportOutcome {
  const rows = parseCsvRows(csvText.trim());
  if (rows.length < 2) {
    return {
      ok: false,
      error:
        "CSV must include a header row and at least one task row. Download the template to see the expected columns.",
    };
  }

  const headers = rows[0]!.map((h) =>
    h.toLowerCase().replace(/[^a-z0-9]+/g, "_")
  );
  const colIndex = (candidates: readonly string[]): number =>
    headers.findIndex((h) => candidates.includes(h));

  const iId = colIndex(["task_id", "id", "key", "issue_key"]);
  const iProject = colIndex(["project", "project_name", "board", "campaign"]);
  const iClient = colIndex(["client", "account", "customer"]);
  const iTitle = colIndex(["title", "task", "task_name", "summary", "name"]);
  const iStatus = colIndex(["status", "state", "stage"]);
  const iPriority = colIndex(["priority", "urgency"]);
  const iAssignee = colIndex(["assignee", "owner", "assigned_to", "member"]);
  const iRole = colIndex(["role", "job_title", "position"]);
  const iApprover = colIndex(["approver", "reviewer", "approval_owner"]);
  const iTier = colIndex(["approval_tier", "approval_type", "tier"]);
  const iBlockedHrs = colIndex(["blocked_hours", "blocked_hrs", "stall_hours"]);
  const iWaitHrs = colIndex(["approval_wait_hours", "wait_hours", "wait_hrs"]);
  const iDepends = colIndex(["depends_on", "dependencies", "blocked_by"]);
  const iDue = colIndex(["due_date", "deadline", "due"]);

  if (iTitle === -1) {
    return {
      ok: false,
      error:
        'Could not find a task title column. Include a header named "title", "task", "task_name", or "summary".',
    };
  }

  const simpleRows: SimpleTaskRow[] = rows.slice(1).map((cols, idx) => {
    const get = (i: number) => (i >= 0 ? (cols[i] ?? "").trim() : "");
    const depsRaw = get(iDepends);
    const dependsOn = depsRaw
      ? depsRaw
          .split(/[;|]/)
          .map((s) => s.trim())
          .filter(Boolean)
      : [];

    return {
      id: get(iId) || `T-${idx + 1}`,
      project: get(iProject) || "General Operations",
      client: get(iClient) || undefined,
      title: get(iTitle),
      status: get(iStatus) || "in_progress",
      priority: get(iPriority) || "medium",
      assignee: get(iAssignee) || "Team Member",
      role: get(iRole) || undefined,
      approver: get(iApprover) || undefined,
      approvalTier: get(iTier) || undefined,
      blockedHours:
        cols[iBlockedHrs] !== undefined && cols[iBlockedHrs] !== ""
          ? Number(get(iBlockedHrs))
          : 0,
      approvalWaitHours:
        cols[iWaitHrs] !== undefined && cols[iWaitHrs] !== ""
          ? Number(get(iWaitHrs))
          : 0,
      dependsOn,
      dueDate: get(iDue) || undefined,
    };
  });

  return buildWorkspaceFromRows(simpleRows, meta);
}

/**
 * Parses a JSON export or API payload into a validated WorkspaceDataset.
 */
export function parseJsonToWorkspace(
  jsonText: string,
  fallbackMeta?: Partial<ImportMeta>
): ParseImportOutcome {
  let parsed: unknown;
  try {
    parsed = JSON.parse(jsonText);
  } catch {
    return {
      ok: false,
      error: "Invalid JSON syntax. Please check your file or payload.",
    };
  }

  if (!parsed || typeof parsed !== "object") {
    return { ok: false, error: "JSON payload must be an object." };
  }

  const obj = parsed as Record<string, unknown>;
  const agencyName =
    (typeof obj.agencyName === "string" && obj.agencyName.trim()) ||
    (typeof obj.name === "string" && obj.name.trim()) ||
    fallbackMeta?.agencyName?.trim() ||
    "My Agency";
  const city =
    (typeof obj.city === "string" && obj.city.trim()) ||
    fallbackMeta?.city?.trim() ||
    "Mumbai";

  if (!Array.isArray(obj.tasks) || obj.tasks.length === 0) {
    return {
      ok: false,
      error: 'JSON must include a non-empty "tasks" array.',
    };
  }

  const rows: SimpleTaskRow[] = obj.tasks.map((raw, idx) => {
    const t = (raw && typeof raw === "object"
      ? raw
      : {}) as Record<string, unknown>;
    const deps = Array.isArray(t.dependsOn)
      ? t.dependsOn.map(String)
      : Array.isArray(t.dependsOnTaskIds)
        ? t.dependsOnTaskIds.map(String)
        : [];

    return {
      id: typeof t.id === "string" ? t.id : `T-${idx + 1}`,
      project:
        typeof t.project === "string"
          ? t.project
          : typeof t.projectId === "string"
            ? t.projectId
            : "General Operations",
      client: typeof t.client === "string" ? t.client : undefined,
      title: typeof t.title === "string" ? t.title : "",
      status: typeof t.status === "string" ? t.status : "in_progress",
      priority: typeof t.priority === "string" ? t.priority : "medium",
      assignee:
        typeof t.assignee === "string"
          ? t.assignee
          : typeof t.assigneeId === "string"
            ? t.assigneeId
            : "Team Member",
      role: typeof t.role === "string" ? t.role : undefined,
      approver:
        typeof t.approver === "string"
          ? t.approver
          : typeof t.approverId === "string"
            ? t.approverId
            : undefined,
      approvalTier:
        typeof t.approvalTier === "string" ? t.approvalTier : undefined,
      approvalStage:
        typeof t.approvalStage === "string" ? t.approvalStage : undefined,
      blockedHours:
        t.blockedHours !== undefined && t.blockedHours !== null
          ? Number(t.blockedHours)
          : 0,
      approvalWaitHours:
        t.approvalWaitHours !== undefined && t.approvalWaitHours !== null
          ? Number(t.approvalWaitHours)
          : 0,
      dependsOn: deps,
      dueDate: typeof t.dueDate === "string" ? t.dueDate : undefined,
    };
  });

  return buildWorkspaceFromRows(rows, { agencyName, city });
}
