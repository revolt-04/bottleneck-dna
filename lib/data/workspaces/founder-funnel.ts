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
  { id: "nf-maya", name: "Rohan Deshmukh", role: "Founder & CEO", department: "Leadership", weeklyCapacityHours: 40, approvalAuthority: "founder", backupMemberIds: [] },
  { id: "nf-leo", name: "Kavya Iyer", role: "Creative Director", department: "Brand & Design", weeklyCapacityHours: 40, approvalAuthority: "department_lead", backupMemberIds: ["nf-devon"] },
  { id: "nf-hannah", name: "Sneha Kulkarni", role: "Senior Project Manager", department: "Project Management", weeklyCapacityHours: 40, approvalAuthority: "project_manager", backupMemberIds: ["nf-marcus"] },
  { id: "nf-marcus", name: "Farhan Sheikh", role: "Project Manager", department: "Project Management", weeklyCapacityHours: 40, approvalAuthority: "project_manager", backupMemberIds: ["nf-priya-pm"] },
  { id: "nf-priya-pm", name: "Meera Shah", role: "Project Manager", department: "Project Management", weeklyCapacityHours: 40, approvalAuthority: "project_manager", backupMemberIds: ["nf-hannah"] },
  { id: "nf-devon", name: "Aarav Mehta", role: "Senior Brand Designer", department: "Brand & Design", weeklyCapacityHours: 40, approvalAuthority: "none", backupMemberIds: ["nf-claire"] },
  { id: "nf-claire", name: "Neha Joshi", role: "UI/Visual Designer", department: "Brand & Design", weeklyCapacityHours: 40, approvalAuthority: "none", backupMemberIds: ["nf-devon"] },
  { id: "nf-samir", name: "Vikram Chauhan", role: "Motion Designer", department: "Brand & Design", weeklyCapacityHours: 40, approvalAuthority: "none", backupMemberIds: ["nf-claire"] },
  { id: "nf-elena", name: "Zoya Khan", role: "Senior Copywriter", department: "Copy & Content", weeklyCapacityHours: 40, approvalAuthority: "none", backupMemberIds: ["nf-tobias"] },
  { id: "nf-tobias", name: "Aditya Pawar", role: "Content Strategist", department: "Copy & Content", weeklyCapacityHours: 40, approvalAuthority: "none", backupMemberIds: ["nf-elena"] },
  { id: "nf-diego", name: "Rahul Gaikwad", role: "Web Development Lead", department: "Web & Development", weeklyCapacityHours: 40, approvalAuthority: "none", backupMemberIds: ["nf-lucas"] },
  { id: "nf-lucas", name: "Nikhil D'Souza", role: "Frontend Developer", department: "Web & Development", weeklyCapacityHours: 40, approvalAuthority: "none", backupMemberIds: ["nf-diego"] },
  { id: "nf-nina", name: "Anjali Nair", role: "QA & Launch Specialist", department: "Web & Development", weeklyCapacityHours: 40, approvalAuthority: "none", backupMemberIds: ["nf-lucas"] },
  { id: "nf-jordan", name: "Karan Malhotra", role: "Paid Media Strategist", department: "Paid Media & Strategy", weeklyCapacityHours: 40, approvalAuthority: "none", backupMemberIds: ["nf-amara"] },
  { id: "nf-amara", name: "Roshni Parekh", role: "Performance Analyst", department: "Paid Media & Strategy", weeklyCapacityHours: 40, approvalAuthority: "none", backupMemberIds: ["nf-jordan"] },
];

const projects: Project[] = [
  { id: "nf-p1", name: "Saffron & Dew D2C Skincare Launch", client: "Saffron & Dew Botanics", status: "delayed", dueDate: "2026-12-16", projectManagerId: "nf-hannah", category: "Brand & Web Launch" },
  { id: "nf-p2", name: "Diwali Festive Paid Campaign", client: "Utsav Ethnic Wear", status: "delayed", dueDate: "2026-12-14", projectManagerId: "nf-marcus", category: "Performance Campaign" },
  { id: "nf-p3", name: "Sahyadri Heights Thane Web", client: "Sahyadri Realty Thane", status: "at_risk", dueDate: "2026-12-20", projectManagerId: "nf-priya-pm", category: "Website Redesign" },
  { id: "nf-p4", name: "PaySetu Fintech Onboarding", client: "PaySetu Financial", status: "at_risk", dueDate: "2026-12-19", projectManagerId: "nf-hannah", category: "Product Launch" },
  { id: "nf-p5", name: "Mirchi & Malt Andheri Collateral", client: "Mirchi & Malt Kitchens", status: "on_track", dueDate: "2026-12-24", projectManagerId: "nf-marcus", category: "Brand Collateral" },
  { id: "nf-p6", name: "Zari Looms Wedding Retainer", client: "Zari Looms Couture", status: "on_track", dueDate: "2026-12-28", projectManagerId: "nf-priya-pm", category: "Monthly Retainer" },
];

const blockedFounderSpecs: Array<{
  id: string;
  projectId: string;
  title: string;
  assigneeId: string;
  tier: "routine" | "strategic";
  priority: Task["priority"];
  waitHours: number;
  stage: string;
}> = [
  { id: "nf-t01", projectId: "nf-p1", title: "Brand identity guidelines final lock", assigneeId: "nf-devon", tier: "strategic", priority: "critical", waitHours: 36, stage: "Founder Creative Sign-Off" },
  { id: "nf-t02", projectId: "nf-p1", title: "Homepage hero copy edits", assigneeId: "nf-elena", tier: "routine", priority: "high", waitHours: 30, stage: "Routine Copy & Asset Sign-Off" },
  { id: "nf-t03", projectId: "nf-p1", title: "PDP banner resize pack", assigneeId: "nf-claire", tier: "routine", priority: "medium", waitHours: 28, stage: "Routine Copy & Asset Sign-Off" },
  { id: "nf-t04", projectId: "nf-p1", title: "Print vendor invoice sign-off (₹45,000)", assigneeId: "nf-hannah", tier: "routine", priority: "medium", waitHours: 26, stage: "Routine Copy & Asset Sign-Off" },
  { id: "nf-t05", projectId: "nf-p2", title: "Diwali campaign master concept", assigneeId: "nf-devon", tier: "strategic", priority: "critical", waitHours: 34, stage: "Founder Creative Sign-Off" },
  { id: "nf-t06", projectId: "nf-p2", title: "Meta festive ad copy variants batch A", assigneeId: "nf-elena", tier: "routine", priority: "high", waitHours: 30, stage: "Routine Copy & Asset Sign-Off" },
  { id: "nf-t07", projectId: "nf-p2", title: "Instagram reel asset sign-off", assigneeId: "nf-samir", tier: "routine", priority: "high", waitHours: 29, stage: "Routine Copy & Asset Sign-Off" },
  { id: "nf-t08", projectId: "nf-p2", title: "Stock music license invoice (₹18,500)", assigneeId: "nf-marcus", tier: "routine", priority: "medium", waitHours: 25, stage: "Routine Copy & Asset Sign-Off" },
  { id: "nf-t09", projectId: "nf-p3", title: "Thane residential portal visual direction", assigneeId: "nf-claire", tier: "strategic", priority: "critical", waitHours: 32, stage: "Founder Creative Sign-Off" },
  { id: "nf-t10", projectId: "nf-p3", title: "RERA brochure FAQ copy edits", assigneeId: "nf-tobias", tier: "routine", priority: "high", waitHours: 30, stage: "Routine Copy & Asset Sign-Off" },
  { id: "nf-t11", projectId: "nf-p3", title: "SEO meta tags & alt-text sign-off", assigneeId: "nf-tobias", tier: "routine", priority: "medium", waitHours: 28, stage: "Routine Copy & Asset Sign-Off" },
  { id: "nf-t12", projectId: "nf-p4", title: "KYC onboarding screen microcopy edits", assigneeId: "nf-elena", tier: "routine", priority: "high", waitHours: 31, stage: "Routine Copy & Asset Sign-Off" },
  { id: "nf-t13", projectId: "nf-p4", title: "App store teaser asset sign-off", assigneeId: "nf-samir", tier: "routine", priority: "medium", waitHours: 27, stage: "Routine Copy & Asset Sign-Off" },
  { id: "nf-t14", projectId: "nf-p4", title: "Voiceover studio invoice (₹22,000)", assigneeId: "nf-priya-pm", tier: "routine", priority: "medium", waitHours: 26, stage: "Routine Copy & Asset Sign-Off" },
];

const tasks: Task[] = [
  ...blockedFounderSpecs.map((spec, idx) => ({
    id: spec.id,
    projectId: spec.projectId,
    title: spec.title,
    status: "waiting_approval" as const,
    priority: spec.priority,
    dueDate: `2026-12-${String(10 + (idx % 6)).padStart(2, "0")}`,
    assigneeId: spec.assigneeId,
    dependsOnTaskIds: [],
    requiresApproval: true,
    approverId: "nf-maya",
    approvalTier: spec.tier,
    approvalStage: spec.stage,
    estimatedHours: 6,
    blockedHours: spec.waitHours,
    approvalWaitHours: spec.waitHours,
    blockedReason: `Waiting on Founder approval (${spec.waitHours}h)`,
  })),
  { id: "nf-t15", projectId: "nf-p1", title: "D2C storefront theme scaffolding", status: "in_progress", priority: "high", dueDate: "2026-12-15", assigneeId: "nf-diego", dependsOnTaskIds: ["nf-t01"], requiresApproval: false, approverId: null, approvalTier: null, approvalStage: null, estimatedHours: 14, blockedHours: 0, approvalWaitHours: 0, blockedReason: null },
  { id: "nf-t16", projectId: "nf-p2", title: "Festive paid media UTM & pixel setup", status: "in_progress", priority: "high", dueDate: "2026-12-14", assigneeId: "nf-jordan", dependsOnTaskIds: ["nf-t05"], requiresApproval: false, approverId: null, approvalTier: null, approvalStage: null, estimatedHours: 8, blockedHours: 0, approvalWaitHours: 0, blockedReason: null },
  { id: "nf-t17", projectId: "nf-p3", title: "Accessibility contrast QA", status: "in_progress", priority: "medium", dueDate: "2026-12-18", assigneeId: "nf-nina", dependsOnTaskIds: ["nf-t09"], requiresApproval: false, approverId: null, approvalTier: null, approvalStage: null, estimatedHours: 6, blockedHours: 0, approvalWaitHours: 0, blockedReason: null },
  { id: "nf-t18", projectId: "nf-p4", title: "Interactive UPI fee calculator widget", status: "in_progress", priority: "high", dueDate: "2026-12-18", assigneeId: "nf-lucas", dependsOnTaskIds: ["nf-t12"], requiresApproval: false, approverId: null, approvalTier: null, approvalStage: null, estimatedHours: 12, blockedHours: 0, approvalWaitHours: 0, blockedReason: null },
  { id: "nf-t19", projectId: "nf-p5", title: "Andheri dine-in menu & tent card polish", status: "in_progress", priority: "medium", dueDate: "2026-12-22", assigneeId: "nf-claire", dependsOnTaskIds: [], requiresApproval: true, approverId: "nf-leo", approvalTier: "strategic", approvalStage: "Creative Direction Review", estimatedHours: 8, blockedHours: 0, approvalWaitHours: 6, blockedReason: null },
  { id: "nf-t20", projectId: "nf-p6", title: "Monthly wedding-season analytics deck", status: "in_progress", priority: "low", dueDate: "2026-12-26", assigneeId: "nf-amara", dependsOnTaskIds: [], requiresApproval: false, approverId: null, approvalTier: null, approvalStage: null, estimatedHours: 5, blockedHours: 0, approvalWaitHours: 0, blockedReason: null },
];

const assigneesPool = ["nf-devon", "nf-claire", "nf-samir", "nf-elena", "nf-tobias", "nf-diego", "nf-lucas", "nf-nina", "nf-jordan", "nf-amara"];
const projectIdsPool = ["nf-p1", "nf-p2", "nf-p3", "nf-p4", "nf-p5", "nf-p6"];
for (let i = 21; i <= 50; i++) {
  const idx = i - 21;
  const projectId = projectIdsPool[idx % projectIdsPool.length]!;
  const assigneeId = assigneesPool[idx % assigneesPool.length]!;
  const isFounderApproved = idx < 22;
  const approverId = isFounderApproved
    ? "nf-maya"
    : idx < 27
      ? "nf-leo"
      : idx % 3 === 0
        ? "nf-hannah"
        : idx % 3 === 1
          ? "nf-marcus"
          : "nf-priya-pm";

  tasks.push({
    id: `nf-t${String(i).padStart(2, "0")}`,
    projectId,
    title: `Sprint deliverable #${i} (${projectId.toUpperCase()})`,
    status: "completed",
    priority: idx % 4 === 0 ? "high" : "medium",
    dueDate: "2026-11-28",
    assigneeId,
    dependsOnTaskIds: [],
    requiresApproval: true,
    approverId,
    approvalTier: isFounderApproved && idx < 17 ? "routine" : "strategic",
    approvalStage: isFounderApproved ? "Routine Copy & Asset Sign-Off" : "Creative Direction Review",
    estimatedHours: 6,
    blockedHours: 0,
    approvalWaitHours: isFounderApproved ? 30 : 6,
    blockedReason: null,
  });
}

const approvals: ApprovalRecord[] = [];

blockedFounderSpecs.forEach((spec, idx) => {
  const req = addHoursIso("2026-12-06T08:00:00Z", idx);
  approvals.push({
    id: `nf-apr-${String(idx + 1).padStart(2, "0")}`,
    taskId: spec.id,
    projectId: spec.projectId,
    approverId: "nf-maya",
    type: spec.tier,
    stage: spec.stage,
    status: "pending",
    requestedAt: req,
    decidedAt: null,
    waitHours: spec.waitHours,
  });
});

for (let i = 0; i < 33; i++) {
  const taskNum = 21 + (i % 30);
  const taskId = `nf-t${String(taskNum).padStart(2, "0")}`;
  const projectId = projectIdsPool[i % projectIdsPool.length]!;
  const isRoutine = i < 25;
  const wait = 26 + (i % 9);
  const requestedAt = addHoursIso("2026-09-15T09:00:00Z", i * 48);
  approvals.push({
    id: `nf-apr-${String(15 + i).padStart(2, "0")}`,
    taskId,
    projectId,
    approverId: "nf-maya",
    type: isRoutine ? "routine" : "strategic",
    stage: isRoutine ? "Routine Copy & Asset Sign-Off" : "Founder Creative Sign-Off",
    status: "approved",
    requestedAt,
    decidedAt: addHoursIso(requestedAt, wait),
    waitHours: wait,
  });
}

for (let i = 0; i < 14; i++) {
  const taskId = `nf-t${String(21 + (i % 25)).padStart(2, "0")}`;
  const projectId = projectIdsPool[i % projectIdsPool.length]!;
  const wait = 5 + (i % 3);
  const requestedAt = addHoursIso("2026-09-18T10:00:00Z", i * 110);
  approvals.push({
    id: `nf-apr-${String(48 + i).padStart(2, "0")}`,
    taskId,
    projectId,
    approverId: "nf-leo",
    type: "strategic",
    stage: "Creative Direction Review",
    status: "approved",
    requestedAt,
    decidedAt: addHoursIso(requestedAt, wait),
    waitHours: wait,
  });
}

const events: BlockEventRecord[] = blockedFounderSpecs.map((spec, idx) => {
  const start = addHoursIso("2026-12-06T08:00:00Z", idx * 2);
  return {
    id: `nf-evt-${String(idx + 1).padStart(2, "0")}`,
    taskId: spec.id,
    projectId: spec.projectId,
    stage: spec.stage,
    blockerId: "nf-maya",
    startedAt: start,
    endedAt: null,
    durationHours: spec.waitHours,
    reason: `Queued for Founder approval (${spec.tier})`,
  };
});

export const FOUNDER_FUNNEL_WORKSPACE: WorkspaceDataset = {
  id: "ws-founder-funnel",
  slug: "founder-funnel",
  name: "Bandra Brandworks",
  city: "Mumbai",
  tagline: "Brand, Web & Performance Marketing Agency",
  scenarioTag: "Founder approval funnel",
  scenarioGuidance:
    "77% of approvals route to Founder Rohan Deshmukh (median 30h wait vs 6h for others). Test delegating routine approvals to the 3 PMs in the Simulator to see Creative Director Kavya Iyer emerge as the new top approver.",
  accentColor: "#DF4B26",
  headcount: members.length,
  referenceDate: REFERENCE_DATE,
  agencyId: "ws-founder-funnel",
  agencyName: "Bandra Brandworks",
  agencyType: "Brand, Web & Performance Marketing Agency · Mumbai",
  teamSize: members.length,
  reportingWindowLabel: "Last 90 Days · IST (Ref: 08 Dec 2026)",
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
