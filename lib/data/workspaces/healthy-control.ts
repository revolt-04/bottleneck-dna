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

// 12 people, 5 projects, 40 tasks, 50 approvals
// Control workspace:
// - Approvals evenly distributed across 4 approvers (14, 13, 12, 11 = 28%, 26%, 24%, 22% -> none > 30%)
// - Consistent 3-6h waits; zero blocked tasks; zero repeated blocks
// - No person holds more than 4 tasks (10% <= 20%)
// - Every role has a designated backup
const members: TeamMember[] = [
  { id: "nw-claire", name: "Claire Bennett", role: "Managing Director", department: "Leadership", weeklyCapacityHours: 40, approvalAuthority: "founder", backupMemberIds: ["nw-dan"] },
  { id: "nw-dan", name: "Dan Okonkwo", role: "Senior Project Manager", department: "Project Management", weeklyCapacityHours: 40, approvalAuthority: "project_manager", backupMemberIds: ["nw-priya"] },
  { id: "nw-priya", name: "Priya Menon", role: "Project Manager", department: "Project Management", weeklyCapacityHours: 40, approvalAuthority: "project_manager", backupMemberIds: ["nw-dan"] },
  { id: "nw-jules", name: "Jules Moreau", role: "Creative Lead", department: "Brand & Design", weeklyCapacityHours: 40, approvalAuthority: "department_lead", backupMemberIds: ["nw-tara"] },
  { id: "nw-tara", name: "Tara Sullivan", role: "Senior Designer", department: "Brand & Design", weeklyCapacityHours: 40, approvalAuthority: "none", backupMemberIds: ["nw-jules"] },
  { id: "nw-leo", name: "Leo Alvarez", role: "Motion Designer", department: "Brand & Design", weeklyCapacityHours: 40, approvalAuthority: "none", backupMemberIds: ["nw-tara"] },
  { id: "nw-hannah", name: "Hannah Cho", role: "Copy Lead", department: "Copy & Content", weeklyCapacityHours: 40, approvalAuthority: "none", backupMemberIds: ["nw-sam"] },
  { id: "nw-sam", name: "Sam Al-Farsi", role: "Content Strategist", department: "Copy & Content", weeklyCapacityHours: 40, approvalAuthority: "none", backupMemberIds: ["nw-hannah"] },
  { id: "nw-alex", name: "Alex Petrov", role: "Web Lead", department: "Web & Development", weeklyCapacityHours: 40, approvalAuthority: "none", backupMemberIds: ["nw-maya"] },
  { id: "nw-maya", name: "Maya Lind", role: "Frontend Engineer", department: "Web & Development", weeklyCapacityHours: 40, approvalAuthority: "none", backupMemberIds: ["nw-alex"] },
  { id: "nw-elias", name: "Elias Berg", role: "Paid Media Manager", department: "Paid Media & Strategy", weeklyCapacityHours: 40, approvalAuthority: "none", backupMemberIds: ["nw-nina"] },
  { id: "nw-nina", name: "Nina Ramos", role: "Analytics Lead", department: "Paid Media & Strategy", weeklyCapacityHours: 40, approvalAuthority: "none", backupMemberIds: ["nw-elias"] },
];

const projects: Project[] = [
  { id: "nw-p1", name: "Pinecrest Outdoor Rebrand", client: "Pinecrest Gear", status: "on_track", dueDate: "2026-12-20", projectManagerId: "nw-dan", category: "Brand Refresh" },
  { id: "nw-p2", name: "Cedar & Salt E-Commerce", client: "Cedar & Salt", status: "on_track", dueDate: "2026-12-22", projectManagerId: "nw-priya", category: "Web Store" },
  { id: "nw-p3", name: "Veridian Solar Q1 Launch", client: "Veridian Energy", status: "on_track", dueDate: "2026-12-24", projectManagerId: "nw-dan", category: "Paid Media" },
  { id: "nw-p4", name: "Kindred Bakery Retainer", client: "Kindred Foods", status: "on_track", dueDate: "2026-12-27", projectManagerId: "nw-priya", category: "Social Retainer" },
  { id: "nw-p5", name: "Beacon Legal Website", client: "Beacon LLP", status: "on_track", dueDate: "2026-12-29", projectManagerId: "nw-dan", category: "Website" },
];

const projIds = projects.map((p) => p.id);
const approverIds = ["nw-claire", "nw-dan", "nw-priya", "nw-jules"];

// 40 balanced tasks: each of the 12 members gets 3 or 4 tasks (<= 10% each), zero blocked!
const tasks: Task[] = Array.from({ length: 40 }, (_, idx) => {
  const id = `nw-t${String(idx + 1).padStart(2, "0")}`;
  const projectId = projIds[idx % projIds.length]!;
  const assigneeId = members[idx % members.length]!.id;
  const status = idx < 24 ? ("completed" as const) : ("in_progress" as const);
  const requiresApproval = idx < 28;
  const approverId = requiresApproval ? approverIds[idx % approverIds.length]! : null;
  const waitHours = requiresApproval ? 3 + (idx % 4) : 0; // 3-6h consistent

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

// 50 evenly distributed approvals across 4 approvers:
// nw-claire: 14 (28%), nw-dan: 13 (26%), nw-priya: 12 (24%), nw-jules: 11 (22%) -> max = 28% <= 30%!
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
    const projectId = projIds[aprIndex % projIds.length]!;
    const req = addHoursIso("2026-10-01T09:00:00Z", aprIndex * 32);
    const wait = 3 + (aprIndex % 4); // 3-6h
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
  name: "Northwind Studio",
  tagline: "Balanced Digital & Brand Operations",
  scenarioTag: "Healthy agency (control)",
  scenarioGuidance:
    "This workspace is a healthy control: approvals are spread across 4 reviewers (max 28%), every role has a backup, and waits stay under 6h. The engine should report zero critical bottlenecks.",
  accentColor: "#1B8A72",
  headcount: members.length,
  referenceDate: REFERENCE_DATE,
  agencyId: "ws-healthy-control",
  agencyName: "Northwind Studio",
  agencyType: "Balanced Digital & Brand Operations",
  teamSize: members.length,
  reportingWindowLabel: "Last 60 Days (Ref: Dec 8, 2026)",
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
