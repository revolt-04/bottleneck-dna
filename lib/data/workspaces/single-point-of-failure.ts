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
  { id: "lc-camille", name: "Tanvi Gokhale", role: "Lead Brand Designer", department: "Brand & Design", weeklyCapacityHours: 40, approvalAuthority: "department_lead", backupMemberIds: [] },
  { id: "lc-omar", name: "Cyrus Irani", role: "Managing Partner", department: "Leadership", weeklyCapacityHours: 40, approvalAuthority: "founder", backupMemberIds: ["lc-tessa"] },
  { id: "lc-tessa", name: "Shruti Sawant", role: "Delivery Director", department: "Project Management", weeklyCapacityHours: 40, approvalAuthority: "project_manager", backupMemberIds: ["lc-ravi"] },
  { id: "lc-ravi", name: "Imran Qureshi", role: "Project Manager", department: "Project Management", weeklyCapacityHours: 40, approvalAuthority: "project_manager", backupMemberIds: ["lc-tessa"] },
  { id: "lc-megan", name: "Harshvardhan Bhatia", role: "Strategy Lead", department: "Paid Media & Strategy", weeklyCapacityHours: 40, approvalAuthority: "department_lead", backupMemberIds: ["lc-omar"] },
  { id: "lc-liam", name: "Siddharth Menon", role: "Frontend Engineer", department: "Web & Development", weeklyCapacityHours: 40, approvalAuthority: "none", backupMemberIds: ["lc-sara"] },
  { id: "lc-sara", name: "Komal Patwardhan", role: "Web Developer", department: "Web & Development", weeklyCapacityHours: 40, approvalAuthority: "none", backupMemberIds: ["lc-liam"] },
  { id: "lc-kenji", name: "Ritesh Fernandes", role: "Motion Artist", department: "Brand & Design", weeklyCapacityHours: 40, approvalAuthority: "none", backupMemberIds: ["lc-chloe"] },
  { id: "lc-chloe", name: "Divya Pillai", role: "Production Designer", department: "Brand & Design", weeklyCapacityHours: 40, approvalAuthority: "none", backupMemberIds: ["lc-kenji"] },
  { id: "lc-mateo", name: "Pranav Shinde", role: "Senior Copywriter", department: "Copy & Content", weeklyCapacityHours: 40, approvalAuthority: "none", backupMemberIds: ["lc-grace"] },
  { id: "lc-grace", name: "Nandini Rao", role: "Content Producer", department: "Copy & Content", weeklyCapacityHours: 40, approvalAuthority: "none", backupMemberIds: ["lc-mateo"] },
  { id: "lc-noah", name: "Yashwant Thakur", role: "QA Specialist", department: "Web & Development", weeklyCapacityHours: 40, approvalAuthority: "none", backupMemberIds: ["lc-sara"] },
  { id: "lc-zara", name: "Aisha Siddiqui", role: "Paid Social Manager", department: "Paid Media & Strategy", weeklyCapacityHours: 40, approvalAuthority: "none", backupMemberIds: ["lc-megan"] },
  { id: "lc-ben", name: "Varun Kapoor", role: "Account Coordinator", department: "Project Management", weeklyCapacityHours: 40, approvalAuthority: "none", backupMemberIds: ["lc-ravi"] },
];

const projects: Project[] = [
  { id: "lc-p1", name: "Kora Luxury Watches Identity", client: "Kora Horology Mumbai", status: "delayed", dueDate: "2026-12-16", projectManagerId: "lc-tessa", category: "Brand Identity" },
  { id: "lc-p2", name: "Malabar Home E-Commerce", client: "Malabar Living", status: "delayed", dueDate: "2026-12-18", projectManagerId: "lc-ravi", category: "Web & Brand" },
  { id: "lc-p3", name: "Vana Ayurveda Packaging", client: "Vana Botanicals", status: "at_risk", dueDate: "2026-12-20", projectManagerId: "lc-tessa", category: "Packaging" },
  { id: "lc-p4", name: "Vayu EV Startup Launch Site", client: "Vayu Mobility India", status: "at_risk", dueDate: "2026-12-22", projectManagerId: "lc-ravi", category: "Product Launch" },
  { id: "lc-p5", name: "Deccan Looms Annual Lookbook", client: "Deccan Textiles", status: "on_track", dueDate: "2026-12-28", projectManagerId: "lc-tessa", category: "Editorial" },
];

const tasks: Task[] = [
  { id: "lc-t01", projectId: "lc-p1", title: "Kora brand architecture & monogram", status: "in_progress", priority: "critical", dueDate: "2026-12-11", assigneeId: "lc-camille", dependsOnTaskIds: [], requiresApproval: false, approverId: null, approvalTier: null, approvalStage: null, estimatedHours: 14, blockedHours: 0, approvalWaitHours: 0, blockedReason: null },
  { id: "lc-t02", projectId: "lc-p2", title: "Malabar design tokens & Figma library", status: "in_progress", priority: "critical", dueDate: "2026-12-12", assigneeId: "lc-camille", dependsOnTaskIds: [], requiresApproval: false, approverId: null, approvalTier: null, approvalStage: null, estimatedHours: 16, blockedHours: 0, approvalWaitHours: 0, blockedReason: null },
  { id: "lc-t03", projectId: "lc-p3", title: "Vana packaging dielines & foil specs", status: "in_progress", priority: "high", dueDate: "2026-12-13", assigneeId: "lc-camille", dependsOnTaskIds: [], requiresApproval: false, approverId: null, approvalTier: null, approvalStage: null, estimatedHours: 12, blockedHours: 0, approvalWaitHours: 0, blockedReason: null },
  { id: "lc-t04", projectId: "lc-p4", title: "Vayu EV hero art direction & color grade", status: "in_progress", priority: "high", dueDate: "2026-12-14", assigneeId: "lc-camille", dependsOnTaskIds: [], requiresApproval: false, approverId: null, approvalTier: null, approvalStage: null, estimatedHours: 10, blockedHours: 0, approvalWaitHours: 0, blockedReason: null },
  { id: "lc-t05", projectId: "lc-p5", title: "Festive lookbook grid & cover system", status: "in_progress", priority: "medium", dueDate: "2026-12-19", assigneeId: "lc-camille", dependsOnTaskIds: [], requiresApproval: false, approverId: null, approvalTier: null, approvalStage: null, estimatedHours: 8, blockedHours: 0, approvalWaitHours: 0, blockedReason: null },

  { id: "lc-t06", projectId: "lc-p1", title: "Kora campaign motion title cards", status: "blocked", priority: "critical", dueDate: "2026-12-14", assigneeId: "lc-kenji", dependsOnTaskIds: ["lc-t01"], requiresApproval: false, approverId: null, approvalTier: null, approvalStage: null, estimatedHours: 10, blockedHours: 20, approvalWaitHours: 0, blockedReason: "Waiting on Kora brand architecture" },
  { id: "lc-t07", projectId: "lc-p1", title: "Kora flagship web hero build", status: "blocked", priority: "critical", dueDate: "2026-12-15", assigneeId: "lc-liam", dependsOnTaskIds: ["lc-t01"], requiresApproval: false, approverId: null, approvalTier: null, approvalStage: null, estimatedHours: 14, blockedHours: 18, approvalWaitHours: 0, blockedReason: "Waiting on Kora monogram & palette" },
  { id: "lc-t08", projectId: "lc-p2", title: "Malabar storefront component build", status: "blocked", priority: "critical", dueDate: "2026-12-16", assigneeId: "lc-sara", dependsOnTaskIds: ["lc-t02"], requiresApproval: false, approverId: null, approvalTier: null, approvalStage: null, estimatedHours: 18, blockedHours: 22, approvalWaitHours: 0, blockedReason: "Waiting on Malabar design tokens" },
  { id: "lc-t09", projectId: "lc-p2", title: "Malabar product card production resizes", status: "blocked", priority: "high", dueDate: "2026-12-16", assigneeId: "lc-chloe", dependsOnTaskIds: ["lc-t02"], requiresApproval: false, approverId: null, approvalTier: null, approvalStage: null, estimatedHours: 8, blockedHours: 16, approvalWaitHours: 0, blockedReason: "Waiting on Malabar Figma library" },
  { id: "lc-t10", projectId: "lc-p2", title: "Malabar checkout QA & visual regression", status: "queued", priority: "high", dueDate: "2026-12-17", assigneeId: "lc-noah", dependsOnTaskIds: ["lc-t02"], requiresApproval: false, approverId: null, approvalTier: null, approvalStage: null, estimatedHours: 6, blockedHours: 0, approvalWaitHours: 0, blockedReason: null },
  { id: "lc-t11", projectId: "lc-p3", title: "Vana print preflight & ink check", status: "blocked", priority: "high", dueDate: "2026-12-17", assigneeId: "lc-chloe", dependsOnTaskIds: ["lc-t03"], requiresApproval: false, approverId: null, approvalTier: null, approvalStage: null, estimatedHours: 6, blockedHours: 14, approvalWaitHours: 0, blockedReason: "Waiting on Vana packaging dielines" },
  { id: "lc-t12", projectId: "lc-p3", title: "Vana retail launch copy & inserts", status: "blocked", priority: "medium", dueDate: "2026-12-18", assigneeId: "lc-mateo", dependsOnTaskIds: ["lc-t03"], requiresApproval: false, approverId: null, approvalTier: null, approvalStage: null, estimatedHours: 6, blockedHours: 12, approvalWaitHours: 0, blockedReason: "Waiting on final packaging dimensions" },
  { id: "lc-t13", projectId: "lc-p4", title: "Vayu EV 3D hero interactive section", status: "blocked", priority: "high", dueDate: "2026-12-19", assigneeId: "lc-liam", dependsOnTaskIds: ["lc-t04"], requiresApproval: false, approverId: null, approvalTier: null, approvalStage: null, estimatedHours: 16, blockedHours: 15, approvalWaitHours: 0, blockedReason: "Waiting on Vayu EV hero art direction" },
  { id: "lc-t14", projectId: "lc-p4", title: "Vayu launch paid social cutdowns", status: "blocked", priority: "medium", dueDate: "2026-12-20", assigneeId: "lc-zara", dependsOnTaskIds: ["lc-t04"], requiresApproval: false, approverId: null, approvalTier: null, approvalStage: null, estimatedHours: 8, blockedHours: 10, approvalWaitHours: 0, blockedReason: "Waiting on Vayu visual color grade" },
];

const projIds = ["lc-p1", "lc-p2", "lc-p3", "lc-p4", "lc-p5"];
for (let i = 15; i <= 27; i++) {
  tasks.push({
    id: `lc-t${String(i).padStart(2, "0")}`,
    projectId: projIds[(i - 15) % projIds.length]!,
    title: `Brand system module #${i}`,
    status: "completed",
    priority: "medium",
    dueDate: "2026-11-25",
    assigneeId: "lc-camille",
    dependsOnTaskIds: [],
    requiresApproval: false,
    approverId: null,
    approvalTier: null,
    approvalStage: null,
    estimatedHours: 6,
    blockedHours: 0,
    approvalWaitHours: 0,
    blockedReason: null,
  });
}

const otherMembers = ["lc-omar", "lc-tessa", "lc-ravi", "lc-megan", "lc-liam", "lc-sara", "lc-kenji", "lc-chloe", "lc-mateo", "lc-grace", "lc-noah", "lc-zara", "lc-ben"];
const approverPool = ["lc-omar", "lc-tessa", "lc-ravi", "lc-megan"];
for (let i = 28; i <= 45; i++) {
  const idx = i - 28;
  const approverId = approverPool[idx % approverPool.length]!;
  tasks.push({
    id: `lc-t${String(i).padStart(2, "0")}`,
    projectId: projIds[idx % projIds.length]!,
    title: `Delivery & ops deliverable #${i}`,
    status: idx < 12 ? "completed" : "in_progress",
    priority: "medium",
    dueDate: "2026-12-21",
    assigneeId: otherMembers[idx % otherMembers.length]!,
    dependsOnTaskIds: [],
    requiresApproval: idx < 16,
    approverId: idx < 16 ? approverId : null,
    approvalTier: idx < 16 ? "routine" : null,
    approvalStage: idx < 16 ? "Balanced Peer Review" : null,
    estimatedHours: 5,
    blockedHours: 0,
    approvalWaitHours: idx < 16 ? 5 : 0,
    blockedReason: null,
  });
}

const approvals: ApprovalRecord[] = [];
for (let i = 0; i < 20; i++) {
  const approverId = approverPool[i % approverPool.length]!;
  const taskId = `lc-t${String(28 + (i % 16)).padStart(2, "0")}`;
  const requestedAt = addHoursIso("2026-10-05T09:00:00Z", i * 60);
  const wait = 4 + (i % 3);
  approvals.push({
    id: `lc-apr-${String(i + 1).padStart(2, "0")}`,
    taskId,
    projectId: projIds[i % projIds.length]!,
    approverId,
    type: "routine",
    stage: "Balanced Peer Review",
    status: "approved",
    requestedAt,
    decidedAt: addHoursIso(requestedAt, wait),
    waitHours: wait,
  });
}

const events: BlockEventRecord[] = tasks
  .filter((t) => t.status === "blocked")
  .map((t, idx) => ({
    id: `lc-evt-${String(idx + 1).padStart(2, "0")}`,
    taskId: t.id,
    projectId: t.projectId,
    stage: "Brand System Handoff",
    blockerId: "lc-camille",
    startedAt: addHoursIso("2026-12-06T08:00:00Z", idx * 2),
    endedAt: null,
    durationHours: t.blockedHours,
    reason: t.blockedReason ?? "Waiting on upstream brand system",
  }));

export const SINGLE_POINT_OF_FAILURE_WORKSPACE: WorkspaceDataset = {
  id: "ws-single-point-of-failure",
  slug: "single-point-of-failure",
  name: "Colaba Creative Co.",
  city: "Mumbai",
  tagline: "Brand Architecture & Digital Product Studio",
  scenarioTag: "Single point of failure",
  scenarioGuidance:
    "Approvals are balanced, but the organization over-relies on Lead Brand Designer Tanvi Gokhale (40% of tasks, 9 downstream dependents, zero backup). Add a backup in the Simulator to lower at-risk tasks.",
  accentColor: "#1B4FD8",
  headcount: members.length,
  referenceDate: REFERENCE_DATE,
  agencyId: "ws-single-point-of-failure",
  agencyName: "Colaba Creative Co.",
  agencyType: "Brand Architecture & Digital Product Studio · Mumbai",
  teamSize: members.length,
  reportingWindowLabel: "Last 60 Days · IST (Ref: 08 Dec 2026)",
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
