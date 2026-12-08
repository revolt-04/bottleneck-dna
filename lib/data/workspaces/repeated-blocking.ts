import type {
  ApprovalRecord,
  BlockEventRecord,
  Project,
  Task,
  TeamMember,
  WorkspaceDataset,
} from "../../domain/types.ts";
import { addHoursIso, buildDependencyRecords } from "./helpers.ts";

const REFERENCE_DATE = "2026-12-08";

// 13 people, 5 projects, 45 tasks
// "Nova Skincare Launch" was blocked 5 times in 6 weeks (42 days), ALWAYS at
// "Legal & Compliance Review", each block lasting 2-4 days (48h, 72h, 60h, 96h, 54h).
// Other projects pass through the same reviewer (Rachel Kim) with normal 4-6h waits.
const members: TeamMember[] = [
  { id: "hs-rachel", name: "Rachel Kim", role: "Legal & Compliance Reviewer", department: "Leadership", weeklyCapacityHours: 40, approvalAuthority: "department_lead", backupMemberIds: [] },
  { id: "hs-david", name: "David Mensah", role: "Operations Director", department: "Leadership", weeklyCapacityHours: 40, approvalAuthority: "founder", backupMemberIds: ["hs-sofia"] },
  { id: "hs-sofia", name: "Sofia Reyes", role: "Senior Project Manager", department: "Project Management", weeklyCapacityHours: 40, approvalAuthority: "project_manager", backupMemberIds: ["hs-ethan"] },
  { id: "hs-ethan", name: "Ethan Brooks", role: "Project Manager", department: "Project Management", weeklyCapacityHours: 40, approvalAuthority: "project_manager", backupMemberIds: ["hs-sofia"] },
  { id: "hs-ananya", name: "Ananya Iyer", role: "Brand Designer", department: "Brand & Design", weeklyCapacityHours: 40, approvalAuthority: "none", backupMemberIds: ["hs-felix"] },
  { id: "hs-felix", name: "Felix Weber", role: "Visual Designer", department: "Brand & Design", weeklyCapacityHours: 40, approvalAuthority: "none", backupMemberIds: ["hs-ananya"] },
  { id: "hs-nora", name: "Nora Alverez", role: "Senior Copywriter", department: "Copy & Content", weeklyCapacityHours: 40, approvalAuthority: "none", backupMemberIds: ["hs-caleb"] },
  { id: "hs-caleb", name: "Caleb Foster", role: "Claims & Copy Writer", department: "Copy & Content", weeklyCapacityHours: 40, approvalAuthority: "none", backupMemberIds: ["hs-nora"] },
  { id: "hs-mei", name: "Mei-Ling Zhou", role: "Web Lead", department: "Web & Development", weeklyCapacityHours: 40, approvalAuthority: "none", backupMemberIds: ["hs-tariq"] },
  { id: "hs-tariq", name: "Tariq Hassan", role: "Frontend Developer", department: "Web & Development", weeklyCapacityHours: 40, approvalAuthority: "none", backupMemberIds: ["hs-mei"] },
  { id: "hs-julia", name: "Julia Novak", role: "QA Analyst", department: "Web & Development", weeklyCapacityHours: 40, approvalAuthority: "none", backupMemberIds: ["hs-tariq"] },
  { id: "hs-andre", name: "Andre Baptiste", role: "Paid Media Lead", department: "Paid Media & Strategy", weeklyCapacityHours: 40, approvalAuthority: "none", backupMemberIds: ["hs-kate"] },
  { id: "hs-kate", name: "Kate O'Sullivan", role: "Growth Strategist", department: "Paid Media & Strategy", weeklyCapacityHours: 40, approvalAuthority: "none", backupMemberIds: ["hs-andre"] },
];

const projects: Project[] = [
  { id: "hs-nova", name: "Nova Skincare Launch", client: "Nova Derm Labs", status: "delayed", dueDate: "2026-12-16", projectManagerId: "hs-sofia", category: "Regulated Product Launch" },
  { id: "hs-p2", name: "Bramble Outdoor Campaign", client: "Bramble Gear", status: "on_track", dueDate: "2026-12-20", projectManagerId: "hs-ethan", category: "Seasonal Campaign" },
  { id: "hs-p3", name: "Atlas Freight Rebrand", client: "Atlas Logistics", status: "on_track", dueDate: "2026-12-22", projectManagerId: "hs-sofia", category: "B2B Brand" },
  { id: "hs-p4", name: "Oakhaven Senior Care Web", client: "Oakhaven Group", status: "on_track", dueDate: "2026-12-26", projectManagerId: "hs-ethan", category: "Website" },
  { id: "hs-p5", name: "Pulse Fitness Retention", client: "Pulse Studios", status: "on_track", dueDate: "2026-12-29", projectManagerId: "hs-sofia", category: "Lifecycle" },
];

// 5 Nova Skincare tasks that hit Legal & Compliance Review over the past 6 weeks (Oct 29 -> Dec 8, 2026)
const novaLegalBlocks = [
  { taskId: "hs-t01", title: "Nova clinical claim substantiation copy", startedAt: "2026-10-30T09:00:00Z", durationHours: 48, status: "completed" as const },
  { taskId: "hs-t02", title: "Nova ingredient panel & FDA disclaimer", startedAt: "2026-11-06T10:00:00Z", durationHours: 72, status: "completed" as const },
  { taskId: "hs-t03", title: "Nova before/after ad compliance check", startedAt: "2026-11-15T09:00:00Z", durationHours: 60, status: "completed" as const },
  { taskId: "hs-t04", title: "Nova influencer disclosure script", startedAt: "2026-11-24T08:00:00Z", durationHours: 96, status: "completed" as const },
  { taskId: "hs-t05", title: "Nova launch landing page legal sign-off", startedAt: "2026-12-05T12:00:00Z", durationHours: 54, status: "waiting_approval" as const },
];

const tasks: Task[] = [
  ...novaLegalBlocks.map((b, idx) => ({
    id: b.taskId,
    projectId: "hs-nova",
    title: b.title,
    status: b.status,
    priority: "critical" as const,
    dueDate: idx === 4 ? "2026-12-11" : "2026-11-28",
    assigneeId: idx % 2 === 0 ? "hs-nora" : "hs-caleb",
    dependsOnTaskIds: [],
    requiresApproval: true,
    approverId: "hs-rachel",
    approvalTier: "legal" as const,
    approvalStage: "Legal & Compliance Review",
    estimatedHours: 6,
    blockedHours: b.status === "waiting_approval" ? b.durationHours : 0,
    approvalWaitHours: b.durationHours,
    blockedReason:
      b.status === "waiting_approval"
        ? `Repeated legal review hold (${b.durationHours}h)`
        : null,
  })),
  // 2 downstream Nova tasks currently blocked by hs-t05
  { id: "hs-t06", projectId: "hs-nova", title: "Nova Shopify landing page publish", status: "blocked", priority: "critical", dueDate: "2026-12-14", assigneeId: "hs-mei", dependsOnTaskIds: ["hs-t05"], requiresApproval: false, approverId: null, approvalTier: null, approvalStage: null, estimatedHours: 8, blockedHours: 30, approvalWaitHours: 0, blockedReason: "Waiting on Nova launch landing page legal sign-off" },
  { id: "hs-t07", projectId: "hs-nova", title: "Nova paid launch ad trafficking", status: "blocked", priority: "high", dueDate: "2026-12-15", assigneeId: "hs-andre", dependsOnTaskIds: ["hs-t05"], requiresApproval: false, approverId: null, approvalTier: null, approvalStage: null, estimatedHours: 6, blockedHours: 24, approvalWaitHours: 0, blockedReason: "Waiting on Nova launch landing page legal sign-off" },
];

// Add 38 normal tasks across the other 4 projects (hs-t08..hs-t45) -> total = 45 tasks
const otherProjects = ["hs-p2", "hs-p3", "hs-p4", "hs-p5"];
const allAssignees = ["hs-ananya", "hs-felix", "hs-nora", "hs-caleb", "hs-mei", "hs-tariq", "hs-julia", "hs-andre", "hs-kate"];
const otherApprovers = ["hs-rachel", "hs-david", "hs-sofia", "hs-ethan"];

for (let i = 8; i <= 45; i++) {
  const idx = i - 8;
  const projectId = otherProjects[idx % otherProjects.length]!;
  const needsApproval = idx < 16;
  const approverId = needsApproval ? otherApprovers[idx % otherApprovers.length]! : null;
  tasks.push({
    id: `hs-t${String(i).padStart(2, "0")}`,
    projectId,
    title: `Campaign execution task #${i}`,
    status: idx < 26 ? "completed" : "in_progress",
    priority: idx % 3 === 0 ? "high" : "medium",
    dueDate: "2026-12-22",
    assigneeId: allAssignees[idx % allAssignees.length]!,
    dependsOnTaskIds: [],
    requiresApproval: needsApproval,
    approverId,
    approvalTier: needsApproval ? (approverId === "hs-rachel" ? "legal" : "routine") : null,
    approvalStage: needsApproval
      ? approverId === "hs-rachel"
        ? "Legal & Compliance Review"
        : "PM Review"
      : null,
    estimatedHours: 5,
    blockedHours: 0,
    approvalWaitHours: needsApproval ? 5 : 0,
    blockedReason: null,
  });
}

const approvals: ApprovalRecord[] = [
  // The 5 Nova legal approvals (2-4 days each)
  ...novaLegalBlocks.map((b, idx) => ({
    id: `hs-apr-nova-${idx + 1}`,
    taskId: b.taskId,
    projectId: "hs-nova",
    approverId: "hs-rachel",
    type: "legal" as const,
    stage: "Legal & Compliance Review",
    status: b.status === "waiting_approval" ? ("pending" as const) : ("approved" as const),
    requestedAt: b.startedAt,
    decidedAt:
      b.status === "waiting_approval"
        ? null
        : addHoursIso(b.startedAt, b.durationHours),
    waitHours: b.durationHours,
  })),
  // 16 fast approvals across other projects (including Rachel reviewing non-Nova projects in 5h)
  ...Array.from({ length: 16 }, (_, idx) => {
    const taskId = `hs-t${String(8 + idx).padStart(2, "0")}`;
    const projectId = otherProjects[idx % otherProjects.length]!;
    const approverId = otherApprovers[idx % otherApprovers.length]!;
    const req = addHoursIso("2026-10-20T09:00:00Z", idx * 48);
    const wait = 4 + (idx % 3);
    return {
      id: `hs-apr-ok-${idx + 1}`,
      taskId,
      projectId,
      approverId,
      type: approverId === "hs-rachel" ? ("legal" as const) : ("routine" as const),
      stage: approverId === "hs-rachel" ? "Legal & Compliance Review" : "PM Review",
      status: "approved" as const,
      requestedAt: req,
      decidedAt: addHoursIso(req, wait),
      waitHours: wait,
    };
  }),
];

// Exactly 5 timestamped block events on Nova Skincare Launch within 42 days (Oct 30 -> Dec 8, 2026)
const events: BlockEventRecord[] = novaLegalBlocks.map((b, idx) => ({
  id: `hs-evt-nova-${idx + 1}`,
  taskId: b.taskId,
  projectId: "hs-nova",
  stage: "Legal & Compliance Review",
  blockerId: "hs-rachel",
  startedAt: b.startedAt,
  endedAt:
    b.status === "waiting_approval"
      ? null
      : addHoursIso(b.startedAt, b.durationHours),
  durationHours: b.durationHours,
  reason: `Nova Skincare blocked at Legal & Compliance Review (${b.durationHours}h)`,
}));

export const REPEATED_BLOCKING_WORKSPACE: WorkspaceDataset = {
  id: "ws-repeated-blocking",
  slug: "repeated-blocking",
  name: "Harbor Street Agency",
  tagline: "Health, Beauty & Regulated Consumer Marketing",
  scenarioTag: "Project that keeps stalling",
  scenarioGuidance:
    "Nova Skincare Launch stalled 5 times in 6 weeks at Legal & Compliance Review (2–4 days each), while other projects pass the same reviewer normally. Test adding a backup legal reviewer in the Simulator.",
  accentColor: "#5B3CC4",
  headcount: members.length,
  referenceDate: REFERENCE_DATE,
  agencyId: "ws-repeated-blocking",
  agencyName: "Harbor Street Agency",
  agencyType: "Health, Beauty & Regulated Consumer Marketing",
  teamSize: members.length,
  reportingWindowLabel: "Last 6 Weeks (Ref: Dec 8, 2026)",
  isDemo: true,
  dataLabel: "Demo data",
  lastUpdatedIso: `${REFERENCE_DATE}T18:00:00Z`,
  members,
  employees: members,
  projects,
  tasks,
  dependencies: buildDependencyRecords(tasks),
  approvals,
  events,
};
