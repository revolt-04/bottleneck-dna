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

// 12 people, 5 projects, 40 tasks
// "Spring Campaign" has a 7-task dependency chain (cl-t01 -> ... -> cl-t07) stalled by
// one delayed brief approval (cl-t01).
// 3 tasks (cl-t02, cl-t03, cl-t04) are blocked simultaneously during the exact same 40h
// window (2026-12-06T08:00:00Z -> 2026-12-08T00:00:00Z).
// Naive blocked sum = 120h; merged elapsed blocked hours = 40h!
const members: TeamMember[] = [
  { id: "cl-helena", name: "Helena Park", role: "Strategy Director", department: "Paid Media & Strategy", weeklyCapacityHours: 40, approvalAuthority: "founder", backupMemberIds: ["cl-victor"] },
  { id: "cl-victor", name: "Victor Morales", role: "Senior Project Manager", department: "Project Management", weeklyCapacityHours: 40, approvalAuthority: "project_manager", backupMemberIds: ["cl-helena"] },
  { id: "cl-iris", name: "Iris Lindqvist", role: "Project Manager", department: "Project Management", weeklyCapacityHours: 40, approvalAuthority: "project_manager", backupMemberIds: ["cl-victor"] },
  { id: "cl-dante", name: "Dante Rossi", role: "Art Director", department: "Brand & Design", weeklyCapacityHours: 40, approvalAuthority: "department_lead", backupMemberIds: ["cl-maya"] },
  { id: "cl-maya", name: "Maya Patel", role: "Senior Designer", department: "Brand & Design", weeklyCapacityHours: 40, approvalAuthority: "none", backupMemberIds: ["cl-dante"] },
  { id: "cl-finn", name: "Finn O'Brien", role: "Motion Designer", department: "Brand & Design", weeklyCapacityHours: 40, approvalAuthority: "none", backupMemberIds: ["cl-maya"] },
  { id: "cl-naomi", name: "Naomi Osei", role: "Copy Lead", department: "Copy & Content", weeklyCapacityHours: 40, approvalAuthority: "department_lead", backupMemberIds: ["cl-arthur"] },
  { id: "cl-arthur", name: "Arthur Chen", role: "Copywriter", department: "Copy & Content", weeklyCapacityHours: 40, approvalAuthority: "none", backupMemberIds: ["cl-naomi"] },
  { id: "cl-sienna", name: "Sienna Brooks", role: "Web Engineer", department: "Web & Development", weeklyCapacityHours: 40, approvalAuthority: "none", backupMemberIds: ["cl-rafael"] },
  { id: "cl-rafael", name: "Rafael Gomez", role: "Frontend Developer", department: "Web & Development", weeklyCapacityHours: 40, approvalAuthority: "none", backupMemberIds: ["cl-sienna"] },
  { id: "cl-clara", name: "Clara Novak", role: "QA Lead", department: "Web & Development", weeklyCapacityHours: 40, approvalAuthority: "none", backupMemberIds: ["cl-rafael"] },
  { id: "cl-owen", name: "Owen Sato", role: "Media Buyer", department: "Paid Media & Strategy", weeklyCapacityHours: 40, approvalAuthority: "none", backupMemberIds: ["cl-helena"] },
];

const projects: Project[] = [
  { id: "cl-spring", name: "Spring Campaign", client: "Meadowlark Apparel", status: "delayed", dueDate: "2026-12-16", projectManagerId: "cl-victor", category: "Integrated Campaign" },
  { id: "cl-p2", name: "Ridgeway Coffee Packaging", client: "Ridgeway Roasters", status: "on_track", dueDate: "2026-12-20", projectManagerId: "cl-iris", category: "Packaging" },
  { id: "cl-p3", name: "Cobalt Robotics Site", client: "Cobalt AI", status: "on_track", dueDate: "2026-12-22", projectManagerId: "cl-victor", category: "Web Build" },
  { id: "cl-p4", name: "Tidepool Audio Launch", client: "Tidepool", status: "on_track", dueDate: "2026-12-26", projectManagerId: "cl-iris", category: "Product Launch" },
  { id: "cl-p5", name: "Larkspur Q1 Retainer", client: "Larkspur Home", status: "on_track", dueDate: "2026-12-29", projectManagerId: "cl-victor", category: "Retainer" },
];

// 7-task critical dependency chain on Spring Campaign:
// cl-t01 (delayed brief approval) -> cl-t02 -> cl-t03 -> cl-t04 -> cl-t05 -> cl-t06 -> cl-t07
// cl-t02, cl-t03, cl-t04 are blocked simultaneously during the exact same 40h window!
const tasks: Task[] = [
  { id: "cl-t01", projectId: "cl-spring", title: "Spring Campaign creative brief approval", status: "in_progress", priority: "critical", dueDate: "2026-12-09", assigneeId: "cl-naomi", dependsOnTaskIds: [], requiresApproval: true, approverId: "cl-helena", approvalTier: "strategic", approvalStage: "Brief Sign-Off", estimatedHours: 6, blockedHours: 0, approvalWaitHours: 40, blockedReason: "Brief approval delayed 40h" },
  { id: "cl-t02", projectId: "cl-spring", title: "Campaign hero visual concept", status: "blocked", priority: "critical", dueDate: "2026-12-11", assigneeId: "cl-dante", dependsOnTaskIds: ["cl-t01"], requiresApproval: false, approverId: null, approvalTier: null, approvalStage: null, estimatedHours: 10, blockedHours: 40, approvalWaitHours: 0, blockedReason: "Blocked waiting on Spring Campaign brief approval" },
  { id: "cl-t03", projectId: "cl-spring", title: "Lookbook & landing page wireframes", status: "blocked", priority: "critical", dueDate: "2026-12-12", assigneeId: "cl-maya", dependsOnTaskIds: ["cl-t02"], requiresApproval: false, approverId: null, approvalTier: null, approvalStage: null, estimatedHours: 12, blockedHours: 40, approvalWaitHours: 0, blockedReason: "Blocked in 7-task Spring Campaign chain" },
  { id: "cl-t04", projectId: "cl-spring", title: "Social video & motion cutdowns", status: "blocked", priority: "high", dueDate: "2026-12-13", assigneeId: "cl-finn", dependsOnTaskIds: ["cl-t03"], requiresApproval: false, approverId: null, approvalTier: null, approvalStage: null, estimatedHours: 10, blockedHours: 40, approvalWaitHours: 0, blockedReason: "Blocked in 7-task Spring Campaign chain" },
  { id: "cl-t05", projectId: "cl-spring", title: "Campaign microsite frontend build", status: "queued", priority: "high", dueDate: "2026-12-14", assigneeId: "cl-sienna", dependsOnTaskIds: ["cl-t04"], requiresApproval: false, approverId: null, approvalTier: null, approvalStage: null, estimatedHours: 14, blockedHours: 0, approvalWaitHours: 0, blockedReason: null },
  { id: "cl-t06", projectId: "cl-spring", title: "Cross-device launch QA pass", status: "queued", priority: "high", dueDate: "2026-12-15", assigneeId: "cl-clara", dependsOnTaskIds: ["cl-t05"], requiresApproval: false, approverId: null, approvalTier: null, approvalStage: null, estimatedHours: 6, blockedHours: 0, approvalWaitHours: 0, blockedReason: null },
  { id: "cl-t07", projectId: "cl-spring", title: "Paid media trafficking & go-live", status: "queued", priority: "critical", dueDate: "2026-12-16", assigneeId: "cl-owen", dependsOnTaskIds: ["cl-t06"], requiresApproval: false, approverId: null, approvalTier: null, approvalStage: null, estimatedHours: 5, blockedHours: 0, approvalWaitHours: 0, blockedReason: null },
];

// Add 33 healthy tasks across the remaining 4 projects (cl-t08..cl-t40) -> total = 40 tasks
const otherProjects = ["cl-p2", "cl-p3", "cl-p4", "cl-p5"];
const allAssignees = ["cl-dante", "cl-maya", "cl-finn", "cl-naomi", "cl-arthur", "cl-sienna", "cl-rafael", "cl-clara", "cl-owen"];
const approverPool = ["cl-helena", "cl-victor", "cl-iris", "cl-dante"];

for (let i = 8; i <= 40; i++) {
  const idx = i - 8;
  const projectId = otherProjects[idx % otherProjects.length]!;
  const needsApproval = idx < 12;
  tasks.push({
    id: `cl-t${String(i).padStart(2, "0")}`,
    projectId,
    title: `Studio deliverable #${i}`,
    status: idx < 22 ? "completed" : "in_progress",
    priority: "medium",
    dueDate: "2026-12-22",
    assigneeId: allAssignees[idx % allAssignees.length]!,
    dependsOnTaskIds: [],
    requiresApproval: needsApproval,
    approverId: needsApproval ? approverPool[idx % approverPool.length]! : null,
    approvalTier: needsApproval ? "routine" : null,
    approvalStage: needsApproval ? "Standard Review" : null,
    estimatedHours: 5,
    blockedHours: 0,
    approvalWaitHours: needsApproval ? 5 : 0,
    blockedReason: null,
  });
}

const approvals: ApprovalRecord[] = [
  {
    id: "cl-apr-01",
    taskId: "cl-t01",
    projectId: "cl-spring",
    approverId: "cl-helena",
    type: "strategic",
    stage: "Brief Sign-Off",
    status: "pending",
    requestedAt: "2026-12-06T08:00:00Z",
    decidedAt: null,
    waitHours: 40,
  },
  ...Array.from({ length: 12 }, (_, idx) => {
    const req = addHoursIso("2026-11-01T09:00:00Z", idx * 48);
    const wait = 4 + (idx % 3);
    return {
      id: `cl-apr-${String(idx + 2).padStart(2, "0")}`,
      taskId: `cl-t${String(8 + idx).padStart(2, "0")}`,
      projectId: otherProjects[idx % otherProjects.length]!,
      approverId: approverPool[idx % approverPool.length]!,
      type: "routine" as const,
      stage: "Standard Review",
      status: "approved" as const,
      requestedAt: req,
      decidedAt: addHoursIso(req, wait),
      waitHours: wait,
    };
  }),
];

// 3 overlapping block events sharing the exact same 40h window:
// 2026-12-06T08:00:00Z -> 2026-12-08T00:00:00Z (40 hours)
// Naive sum = 40 + 40 + 40 = 120h; Merged union = 40h!
const OVERLAP_START = "2026-12-06T08:00:00Z";
const OVERLAP_END = "2026-12-08T00:00:00Z";

const events: BlockEventRecord[] = [
  {
    id: "cl-evt-01",
    taskId: "cl-t02",
    projectId: "cl-spring",
    stage: "Brief Sign-Off",
    blockerId: "cl-helena",
    startedAt: OVERLAP_START,
    endedAt: OVERLAP_END,
    durationHours: 40,
    reason: "Blocked simultaneously on Spring Campaign brief approval",
  },
  {
    id: "cl-evt-02",
    taskId: "cl-t03",
    projectId: "cl-spring",
    stage: "Brief Sign-Off",
    blockerId: "cl-helena",
    startedAt: OVERLAP_START,
    endedAt: OVERLAP_END,
    durationHours: 40,
    reason: "Blocked simultaneously on Spring Campaign brief approval",
  },
  {
    id: "cl-evt-03",
    taskId: "cl-t04",
    projectId: "cl-spring",
    stage: "Brief Sign-Off",
    blockerId: "cl-helena",
    startedAt: OVERLAP_START,
    endedAt: OVERLAP_END,
    durationHours: 40,
    reason: "Blocked simultaneously on Spring Campaign brief approval",
  },
];

export const CHAIN_REACTION_WORKSPACE: WorkspaceDataset = {
  id: "ws-chain-reaction",
  slug: "chain-reaction",
  name: "Copperleaf Studio",
  tagline: "Integrated Campaign & Creative Production",
  scenarioTag: "Overlapping blocks, no double counting",
  scenarioGuidance:
    "Spring Campaign has a 7-task dependency chain where 3 tasks are blocked during the exact same 40h window. Check Impact Analysis to compare the 120h naive sum vs. 40h merged elapsed time.",
  accentColor: "#DF8B17",
  headcount: members.length,
  referenceDate: REFERENCE_DATE,
  agencyId: "ws-chain-reaction",
  agencyName: "Copperleaf Studio",
  agencyType: "Integrated Campaign & Creative Production",
  teamSize: members.length,
  reportingWindowLabel: "Last 30 Days (Ref: Dec 8, 2026)",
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
