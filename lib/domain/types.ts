export type Department =
  | "Leadership"
  | "Project Management"
  | "Brand & Design"
  | "Copy & Content"
  | "Web & Development"
  | "Paid Media & Strategy";

export type ApprovalAuthority = "founder" | "project_manager" | "department_lead" | "none";

export type ApprovalTier = "routine" | "strategic" | "client_signoff";

export type TaskStatus =
  | "completed"
  | "in_progress"
  | "blocked"
  | "waiting_approval"
  | "queued";

export type ProjectStatus = "on_track" | "at_risk" | "delayed";

export type MetricSeverity = "healthy" | "watch" | "critical";

export type BottleneckRuleType =
  | "approval_concentration"
  | "dependency_hub"
  | "cross_project_handoff";

export interface TeamMember {
  readonly id: string;
  readonly name: string;
  readonly role: string;
  readonly department: Department;
  readonly weeklyCapacityHours: number;
  readonly approvalAuthority: ApprovalAuthority;
}

export interface Project {
  readonly id: string;
  readonly name: string;
  readonly client: string;
  readonly status: ProjectStatus;
  readonly dueDate: string;
  readonly projectManagerId: string;
  readonly category: string;
}

export interface Task {
  readonly id: string;
  readonly projectId: string;
  readonly title: string;
  readonly status: TaskStatus;
  readonly assigneeId: string;
  readonly dependsOnTaskIds: readonly string[];
  readonly requiresApproval: boolean;
  readonly approverId: string | null;
  readonly approvalTier: ApprovalTier | null;
  readonly estimatedHours: number;
  readonly blockedHours: number;
  readonly approvalWaitHours: number;
  readonly blockedReason: string | null;
}

export interface AgencyDataset {
  readonly agencyId: string;
  readonly agencyName: string;
  readonly agencyType: string;
  readonly teamSize: number;
  readonly reportingWindowLabel: string;
  readonly isDemo: boolean;
  readonly dataLabel: "Demo data" | "Live workspace";
  readonly lastUpdatedIso: string;
  readonly members: readonly TeamMember[];
  readonly projects: readonly Project[];
  readonly tasks: readonly Task[];
}

export interface MetricCardData {
  readonly id: string;
  readonly label: string;
  readonly formattedValue: string;
  readonly numericValue: number;
  readonly unit: string;
  readonly subtext: string;
  readonly formula: string;
  readonly calculationBreakdown: string;
  readonly sourceScope: string;
  readonly severity: MetricSeverity;
  readonly supportingTaskIds: readonly string[];
}

export interface BottleneckEvidence {
  readonly label: string;
  readonly value: string;
}

export interface DetectedBottleneck {
  readonly id: string;
  readonly ruleId: string;
  readonly ruleName: string;
  readonly type: BottleneckRuleType;
  readonly title: string;
  readonly severity: MetricSeverity;
  readonly structuralExplanation: string;
  readonly blamelessContext: string;
  readonly formula: string;
  readonly calculationBreakdown: string;
  readonly impactedTaskCount: number;
  readonly impactedHours: number;
  readonly affectedProjectIds: readonly string[];
  readonly affectedTaskIds: readonly string[];
  readonly evidence: readonly BottleneckEvidence[];
}

export interface ProjectImpactRow {
  readonly projectId: string;
  readonly projectName: string;
  readonly client: string;
  readonly status: ProjectStatus;
  readonly dueDate: string;
  readonly totalTasks: number;
  readonly blockedTasks: number;
  readonly waitingApprovalTasks: number;
  readonly blockedHours: number;
  readonly avgApprovalWaitHours: number | null;
  readonly primaryConstraint: string;
}

export interface OverviewSnapshot {
  readonly dataset: AgencyDataset;
  readonly metrics: readonly MetricCardData[];
  readonly bottlenecks: readonly DetectedBottleneck[];
  readonly projectImpacts: readonly ProjectImpactRow[];
  readonly summary: {
    readonly totalProjects: number;
    readonly affectedProjects: number;
    readonly totalTasks: number;
    readonly activeTasks: number;
    readonly blockedOrWaitingTasks: number;
    readonly totalBlockedHours: number;
    readonly totalApprovalGatedTasks: number;
    readonly founderRoutineApprovals: number;
  };
}
