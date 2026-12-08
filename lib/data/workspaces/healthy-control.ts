import type {
  ApprovalRecord,
  BlockEventRecord,
  Project,
  Task,
  TeamMember,
  WorkspaceDataset,
} from "../../domain/types.ts";
import {
  addHoursIso,
  buildDependencyRecords,
  pickCyclic,
} from "./helpers.ts";

const REFERENCE_DATE = "2026-12-08";

const members: TeamMember[] = [
  { id: "nw-claire", name: "Anirudh Gokarn", role: "Managing Director", department: "Leadership", weeklyCapacityHours: 40, approvalAuthority: "founder", backupMemberIds: ["nw-dan"] },
  { id: "nw-dan", name: "Bhavna Chawla", role: "Senior Project Manager", department: "Project Management", weeklyCapacityHours: 40, approvalAuthority: "project_manager", backupMemberIds: ["nw-priya"] },
  { id: "nw-priya", name: "Sandeep Patil", role: "Project Manager", department: "Project Management", weeklyCapacityHours: 40, approvalAuthority: "project_manager", backupMemberIds: ["nw-dan"] },
  { id: "nw-jules", name: "Madhuri Naik", role: "Creative Lead", department: "Brand & Design", weeklyCapacityHours: 40, approvalAuthority: "department_lead", backupMemberIds: ["nw-tara"] },
  { id: "nw-tara", name: "Chetan Wagh", role: "Senior Designer", department: "Brand & Design", weeklyCapacityHours: 40, approvalAuthority: "none", backupMemberIds: ["nw-jules"] },
  { id: "nw-leo", name: "Aarti Dalal", role: "Motion Designer", department: "Brand & Design", weeklyCapacityHours: 40, approvalAuthority: "none", backupMemberIds: ["nw-tara"] },
  { id: "nw-hannah", name: "Faisal Merchant", role: "Copy Lead", department: "Copy & Content", weeklyCapacityHours: 40, approvalAuthority: "none", backupMemberIds: ["nw-sam"] },
  { id: "nw-sam", name: "Shreya Hegde", role: "Content Strategist", department: "Copy & Content", weeklyCapacityHours: 40, approvalAuthority: "none", backupMemberIds: ["nw-hannah"] },
  { id: "nw-alex", name: "Nilesh Kadam", role: "Web Lead", department: "Web & Development", weeklyCapacityHours: 40, approvalAuthority: "none", backupMemberIds: ["nw-maya"] },
  { id: "nw-maya", name: "Lakshmi Sundaram", role: "Frontend Engineer", department: "Web & Development", weeklyCapacityHours: 40, approvalAuthority: "none", backupMemberIds: ["nw-alex"] },
  { id: "nw-elias", name: "Akash Malhotra", role: "Paid Media Manager", department: "Paid Media & Strategy", weeklyCapacityHours: 40, approvalAuthority: "none", backupMemberIds: ["nw-nina"] },
  { id: "nw-nina", name: "Preeti Lobo", role: "Analytics Lead", department: "Paid Media & Strategy", weeklyCapacityHours: 40, approvalAuthority: "none", backupMemberIds: ["nw-elias"] },
];

const projects: Project[] = [
  { id: "nw-p1", name: "Sahyadri Trails Outdoor Rebrand", client: "Sahyadri Gear Co.", status: "on_track", dueDate: "2026-12-20", projectManagerId: "nw-dan", category: "Brand Refresh" },
  { id: "nw-p2", name: "Kokum & Spice E-Commerce", client: "Kokum Pantry Mumbai", status: "on_track", dueDate: "2026-12-22", projectManagerId: "nw-priya", category: "Web Store" },
  { id: "nw-p3", name: "Surya Solar Q1 Launch", client: "Surya CleanTech", status: "on_track", dueDate: "2026-12-24", projectManagerId: "nw-dan", category: "Paid Media" },
  { id: "nw-p4", name: "Bombay Bakehouse Retainer", client: "Bombay Bakehouse", status: "on_track", dueDate: "2026-12-27", projectManagerId: "nw-priya", category: "Social Retainer" },
  { id: "nw-p5", name: "Fort Chambers Legal Website", client: "Fort Chambers LLP", status: "on_track", dueDate: "2026-12-29", projectManagerId: "nw-dan", category: "Website" },
];

const projIds = ["nw-p1", "nw-p2", "nw-p3", "nw-p4", "nw-p5"] as const;
const memberIds = [
  "nw-claire",
  "nw-dan",
  "nw-priya",
  "nw-jules",
  "nw-tara",
  "nw-leo",
  "nw-hannah",
  "nw-sam",
  "nw-alex",
  "nw-maya",
  "nw-elias",
  "nw-nina",
] as const;
const approverIds = ["nw-claire", "nw-dan", "nw-priya", "nw-jules"] as const;

const tasks: Task[] = Array.from({ length: 40 }, (_, idx) => {
  const id = `nw-t${String(idx + 1).padStart(2, "0")}`;
  const projectId = pickCyclic(projIds, idx);
  const assigneeId = pickCyclic(memberIds, idx);
  const status = idx < 24 ? ("completed" as const) : ("in_progress" as const);
  const requiresApproval = idx < 28;
  const approverId = requiresApproval ? pickCyclic(approverIds, idx) : null;
  const waitHours = requiresApproval ? 3 + (idx % 4) : 0;

  return {
    id,
    projectId,
    title: `Balanced sprint deliverable #${idx + 1}`,
    status,
    priority: idx % 5 === 0 ? ("high" as const) : ("medium" as const),
    dueDate: "2026-12-24",
    assigneeId,
    dependsOnTaskIds: idx >= 24 && idx < 28 ? [`nw-t${String(idx - 20).padStart(2, "0")}`] : [],
    requiresApproval,
    approverId,
    approvalTier: requiresApproval ? (idx % 4 === 0 ? ("strategic" as const) : ("routine" as const)) : null,
    approvalStage: requiresApproval ? "Delegated Peer Review" : null,
    estimatedHours: 5,
    blockedHours: 0,
    approvalWaitHours: waitHours,
    blockedReason: null,
  };
});

const approverCounts = [
  { id: "nw-claire", count: 14 },
  { id: "nw-dan", count: 13 },
  { id: "nw-priya", count: 12 },
  { id: "nw-jules", count: 11 },
];

const approvals: ApprovalRecord[] = [];
let aprIndex = 0;
for (const entry of approverCounts) {
  for (let i = 0; i < entry.count; i++) {
    const taskId = `nw-t${String((aprIndex % 28) + 1).padStart(2, "0")}`;
    const projectId = pickCyclic(projIds, aprIndex);
    const req = addHoursIso("2026-10-01T09:00:00Z", aprIndex * 32);
    const wait = 3 + (aprIndex % 4);
    approvals.push({
      id: `nw-apr-${String(aprIndex + 1).padStart(2, "0")}`,
      taskId,
      projectId,
      approverId: entry.id,
      type: aprIndex % 4 === 0 ? "strategic" : "routine",
      stage: "Delegated Peer Review",
      status: "approved",
      requestedAt: req,
      decidedAt: addHoursIso(req, wait),
      waitHours: wait,
    });
    aprIndex += 1;
  }
}

const events: BlockEventRecord[] = [];

export const HEALTHY_CONTROL_WORKSPACE: WorkspaceDataset = {
  id: "ws-healthy-control",
  slug: "healthy-control",
  name: "Worli Works Agency",
  city: "Mumbai",
  tagline: "Balanced Digital & Brand Operations",
  scenarioTag: "Healthy agency (control)",
  scenarioGuidance:
    "This workspace is a healthy control: approvals are spread across 4 reviewers (max 28%), every role has a backup, and waits stay under 6h. The engine should report zero critical bottlenecks.",
  accentColor: "#1B8A72",
  headcount: members.length,
  referenceDate: REFERENCE_DATE,
  agencyId: "ws-healthy-control",
  agencyName: "Worli Works Agency",
  agencyType: "Balanced Digital & Brand Operations · Mumbai",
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
