export type Department =
  | "Leadership"
  | "Project Management"
  | "Brand & Design"
  | "Copy & Content"
  | "Web & Development"
  | "Paid Media & Strategy";

export type ApprovalAuthority = "founder" | "project_manager" | "department_lead" | "none";

export type ApprovalTier = "routine" | "strategic" | "legal" | "client_signoff";

export type TaskPriority = "critical" | "high" | "medium" | "low";

export interface DependencyRecord {
  readonly id: string;
  readonly fromTaskId: string;
  readonly toTaskId: string;
  readonly type: "blocks" | "depends_on";
}

export interface ApprovalRecord {
  readonly id: string;
  readonly taskId: string;
  readonly projectId: string;
  readonly approverId: string;
  readonly type: ApprovalTier;
  readonly stage: string;
  readonly status: "pending" | "approved";
  readonly requestedAt: string;
  readonly decidedAt: string | null;
  readonly waitHours: number;
}

export interface BlockEventRecord {
  readonly id: string;
  readonly taskId: string;
  readonly projectId: string;
  readonly stage: string;
  readonly blockerId: string | null;
  readonly startedAt: string;
  readonly endedAt: string | null;
  readonly durationHours: number;
  readonly reason: string;
}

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
  readonly backupMemberIds?: readonly string[];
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
  readonly priority?: TaskPriority;
  readonly dueDate?: string;
  readonly assigneeId: string;
  readonly dependsOnTaskIds: readonly string[];
  readonly requiresApproval: boolean;
  readonly approverId: string | null;
  readonly approvalTier: ApprovalTier | null;
  readonly approvalStage?: string | null;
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
  readonly referenceDate?: string;
  readonly members: readonly TeamMember[];
  readonly projects: readonly Project[];
  readonly tasks: readonly Task[];
  readonly dependencies?: readonly DependencyRecord[];
  readonly approvals?: readonly ApprovalRecord[];
  readonly events?: readonly BlockEventRecord[];
}

export interface WorkspaceDataset extends AgencyDataset {
  readonly id: string;
  readonly slug: string;
  readonly name: string;
  readonly city: string;
  readonly tagline: string;
  readonly scenarioTag: string;
  readonly scenarioGuidance: string;
  readonly accentColor: string;
  readonly headcount: number;
  readonly referenceDate: string;
  readonly employees: readonly TeamMember[];
  readonly dependencies: readonly DependencyRecord[];
  readonly approvals: readonly ApprovalRecord[];
  readonly events: readonly BlockEventRecord[];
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
