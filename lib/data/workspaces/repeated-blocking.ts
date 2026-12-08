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

const members: TeamMember[] = [
  { id: "hs-rachel", name: "Pallavi Chitale", role: "Legal & Compliance Reviewer", department: "Leadership", weeklyCapacityHours: 40, approvalAuthority: "department_lead", backupMemberIds: [] },
  { id: "hs-david", name: "Sameer Merchant", role: "Operations Director", department: "Leadership", weeklyCapacityHours: 40, approvalAuthority: "founder", backupMemberIds: ["hs-sofia"] },
  { id: "hs-sofia", name: "Riya Deshpande", role: "Senior Project Manager", department: "Project Management", weeklyCapacityHours: 40, approvalAuthority: "project_manager", backupMemberIds: ["hs-ethan"] },
  { id: "hs-ethan", name: "Arjun Sengupta", role: "Project Manager", department: "Project Management", weeklyCapacityHours: 40, approvalAuthority: "project_manager", backupMemberIds: ["hs-sofia"] },
  { id: "hs-ananya", name: "Pooja Kamat", role: "Brand Designer", department: "Brand & Design", weeklyCapacityHours: 40, approvalAuthority: "none", backupMemberIds: ["hs-felix"] },
  { id: "hs-felix", name: "Kunal Oberoi", role: "Visual Designer", department: "Brand & Design", weeklyCapacityHours: 40, approvalAuthority: "none", backupMemberIds: ["hs-ananya"] },
  { id: "hs-nora", name: "Sana Mirza", role: "Senior Copywriter", department: "Copy & Content", weeklyCapacityHours: 40, approvalAuthority: "none", backupMemberIds: ["hs-caleb"] },
  { id: "hs-caleb", name: "Tejas Bhosale", role: "Claims & Copy Writer", department: "Copy & Content", weeklyCapacityHours: 40, approvalAuthority: "none", backupMemberIds: ["hs-nora"] },
  { id: "hs-mei", name: "Deepak Shetty", role: "Web Lead", department: "Web & Development", weeklyCapacityHours: 40, approvalAuthority: "none", backupMemberIds: ["hs-tariq"] },
  { id: "hs-tariq", name: "Mitali Banerjee", role: "Frontend Developer", department: "Web & Development", weeklyCapacityHours: 40, approvalAuthority: "none", backupMemberIds: ["hs-mei"] },
  { id: "hs-julia", name: "Omkar Rane", role: "QA Analyst", department: "Web & Development", weeklyCapacityHours: 40, approvalAuthority: "none", backupMemberIds: ["hs-tariq"] },
  { id: "hs-andre", name: "Fiona Rodrigues", role: "Paid Media Lead", department: "Paid Media & Strategy", weeklyCapacityHours: 40, approvalAuthority: "none", backupMemberIds: ["hs-kate"] },
  { id: "hs-kate", name: "Manish Agarwal", role: "Growth Strategist", department: "Paid Media & Strategy", weeklyCapacityHours: 40, approvalAuthority: "none", backupMemberIds: ["hs-andre"] },
];

const projects: Project[] = [
  { id: "hs-nova", name: "Nova Skincare Launch", client: "Nova Derm India", status: "delayed", dueDate: "2026-12-16", projectManagerId: "hs-sofia", category: "Regulated D2C Launch" },
  { id: "hs-p2", name: "Cricket Season Ad Campaign", client: "PitchSide Beverages", status: "on_track", dueDate: "2026-12-20", projectManagerId: "hs-ethan", category: "Seasonal Campaign" },
  { id: "hs-p3", name: "Thane Metro Homes Brand", client: "Konkan Infra Group", status: "on_track", dueDate: "2026-12-22", projectManagerId: "hs-sofia", category: "Real Estate Brand" },
  { id: "hs-p4", name: "Konkan Coast Hospitality Web", client: "Alibaug Stays", status: "on_track", dueDate: "2026-12-26", projectManagerId: "hs-ethan", category: "Website" },
  { id: "hs-p5", name: "Chai & Co Andheri Retention", client: "Chai & Co Cafes", status: "on_track", dueDate: "2026-12-29", projectManagerId: "hs-sofia", category: "Lifecycle" },
];

const novaLegalBlocks = [
  { taskId: "hs-t01", title: "Nova clinical claim substantiation copy", startedAt: "2026-10-30T09:00:00Z", durationHours: 48, status: "completed" as const },
  { taskId: "hs-t02", title: "Nova ingredient panel & AYUSH disclaimer", startedAt: "2026-11-06T10:00:00Z", durationHours: 72, status: "completed" as const },
  { taskId: "hs-t03", title: "Nova before/after ASCI ad compliance check", startedAt: "2026-11-15T09:00:00Z", durationHours: 60, status: "completed" as const },
  { taskId: "hs-t04", title: "Nova creator disclosure script", startedAt: "2026-11-24T08:00:00Z", durationHours: 96, status: "completed" as const },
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
  { id: "hs-t06", projectId: "hs-nova", title: "Nova D2C landing page publish", status: "blocked", priority: "critical", dueDate: "2026-12-14", assigneeId: "hs-mei", dependsOnTaskIds: ["hs-t05"], requiresApproval: false, approverId: null, approvalTier: null, approvalStage: null, estimatedHours: 8, blockedHours: 30, approvalWaitHours: 0, blockedReason: "Waiting on Nova launch landing page legal sign-off" },
  { id: "hs-t07", projectId: "hs-nova", title: "Nova paid launch ad trafficking", status: "blocked", priority: "high", dueDate: "2026-12-15", assigneeId: "hs-andre", dependsOnTaskIds: ["hs-t05"], requiresApproval: false, approverId: null, approvalTier: null, approvalStage: null, estimatedHours: 6, blockedHours: 24, approvalWaitHours: 0, blockedReason: "Waiting on Nova launch landing page legal sign-off" },
];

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
  name: "Powai Pixel Studio",
  city: "Mumbai",
  tagline: "Health, Beauty & Regulated Consumer Marketing",
  scenarioTag: "Project that keeps stalling",
  scenarioGuidance:
    "Nova Skincare Launch stalled 5 times in 6 weeks at Legal & Compliance Review (2–4 days each), while other projects pass Pallavi Chitale normally. Test adding a backup legal reviewer in the Simulator.",
  accentColor: "#5B3CC4",
  headcount: members.length,
  referenceDate: REFERENCE_DATE,
  agencyId: "ws-repeated-blocking",
  agencyName: "Powai Pixel Studio",
  agencyType: "Health, Beauty & Regulated Consumer Marketing · Mumbai",
  teamSize: members.length,
  reportingWindowLabel: "Last 6 Weeks · IST (Ref: 08 Dec 2026)",
  isDemo: true,
  dataLabel: "Demo data",
  lastUpdatedIso: `${REFERENCE_DATE}T18:00:00+05:30`,
  members,
  employees: members,
  projects,
  tasks,
  dependencies: buildDependencyRecords(tasks),
  approvals,
  events,
};
