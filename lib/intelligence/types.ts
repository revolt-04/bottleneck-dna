import type {
  AgencyDataset,
  ApprovalTier,
  Project,
  Task,
  TaskPriority,
  TeamMember,
} from "../domain/types.ts";

export type DetectionCategory =
  | "approval_concentration"
  | "dependency_concentration"
  | "long_waiting_times"
  | "repeated_blocking"
  | "single_point_of_failure";

export type FindingSeverity = "critical" | "high" | "medium" | "low";

export interface IntelligenceConfig {
  /** Reference date ISO (YYYY-MM-DD) for deterministic due-date urgency checks */
  readonly referenceDateIso: string;
  readonly approvalConcentration: {
    readonly minPendingApprovals: number;
    readonly minSharePct: number;
    readonly highSharePct: number;
    readonly criticalSharePct: number;
  };
  readonly dependencyConcentration: {
    readonly minDependentTasks: number;
    readonly minSharePct: number;
    readonly highDependentTasks: number;
    readonly criticalDependentTasks: number;
  };
  readonly longWaitingTimes: {
    readonly defaultThresholdHours: number;
    readonly highPriorityThresholdHours: number;
    readonly criticalPriorityThresholdHours: number;
    readonly urgentDueWithinDays: number;
  };
  readonly repeatedBlocking: {
    readonly minRecurringEvents: number;
    readonly minDistinctProjects: number;
    readonly minProjectDependencyDelays: number;
  };
  readonly singlePointOfFailure: {
    readonly minImpactedTasks: number;
    readonly minAffectedProjects: number;
  };
}

export interface ValidationWarning {
  readonly code:
    | "MISSING_EMPLOYEE"
    | "INVALID_TASK_REFERENCE"
    | "DUPLICATE_DEPENDENCY"
    | "INVALID_PROJECT_REFERENCE"
    | "NEGATIVE_DURATION";
  readonly message: string;
  readonly recordId: string;
}

export interface NormalizedTask extends Task {
  readonly priority: TaskPriority;
  readonly dependsOnTaskIds: readonly string[];
  readonly blockedHours: number;
  readonly approvalWaitHours: number;
}

export interface ValidatedDataset {
  readonly source: AgencyDataset;
  readonly members: readonly TeamMember[];
  readonly projects: readonly Project[];
  readonly tasks: readonly NormalizedTask[];
  readonly memberById: ReadonlyMap<string, TeamMember>;
  readonly projectById: ReadonlyMap<string, Project>;
  readonly taskById: ReadonlyMap<string, NormalizedTask>;
  readonly warnings: readonly ValidationWarning[];
}

export interface AffectedEmployeeRef {
  readonly id: string;
  readonly name: string;
  readonly role: string;
  readonly department: string;
  readonly hasBackup: boolean;
}

export interface AffectedProjectRef {
  readonly id: string;
  readonly name: string;
  readonly client: string;
  readonly dueDate: string;
}

export interface AffectedTaskRef {
  readonly id: string;
  readonly projectId: string;
  readonly title: string;
  readonly status: Task["status"];
  readonly priority: TaskPriority;
  readonly blockedHours: number;
  readonly approvalWaitHours: number;
}

export interface FindingEvidenceItem {
  readonly label: string;
  readonly value: string;
  readonly detail?: string;
}

export interface DetectionRuleMeta {
  readonly ruleId: string;
  readonly ruleName: string;
  readonly category: DetectionCategory;
  readonly thresholdSummary: string;
  readonly formula: string;
  readonly calculation: string;
  readonly severityRationale: string;
}

export interface FindingImpact {
  readonly blockedTasks: number;
  readonly blockedHours: number;
  readonly affectedProjects: number;
  readonly employeesInvolved: number;
  readonly capacityExposurePct: number;
  readonly formula: string;
}

export interface FindingRecommendation {
  readonly id: string;
  readonly findingId: string;
  readonly problem: string;
  readonly suggestedAction: string;
  readonly reason: string;
  readonly expectedEffect: string;
  readonly supportingEvidence: readonly string[];
  readonly assumptions: readonly string[];
}

export interface IntelligenceFinding {
  readonly id: string;
  readonly title: string;
  readonly type: DetectionCategory;
  readonly severity: FindingSeverity;
  readonly affectedEmployee: AffectedEmployeeRef | null;
  readonly evidence: readonly FindingEvidenceItem[];
  readonly detectionRule: DetectionRuleMeta;
  readonly affectedProjects: readonly AffectedProjectRef[];
  readonly affectedTasks: readonly AffectedTaskRef[];
  readonly impact: FindingImpact;
  readonly explanation: string;
  readonly recommendedIntervention: FindingRecommendation;
}

export interface AgencyImpactSummary {
  readonly totalBlockedTasks: number;
  readonly totalBlockedHours: number;
  readonly naiveBlockedHours: number;
  readonly mergedBlockedHours: number;
  readonly hasOverlappingIntervals: boolean;
  readonly affectedProjects: number;
  readonly totalProjects: number;
  readonly employeesInvolved: number;
  readonly totalEmployees: number;
  readonly totalWeeklyCapacityHours: number;
  readonly capacityExposurePct: number;
  readonly deduplicatedTaskIds: readonly string[];
  readonly formulas: {
    readonly blockedTasks: string;
    readonly blockedHours: string;
    readonly intervalMerge: string;
    readonly capacityExposure: string;
  };
  readonly assumptions: readonly string[];
}

export interface ApproverShareStat {
  readonly memberId: string;
  readonly name: string;
  readonly role: string;
  readonly approvalCount: number;
  readonly sharePct: number;
  readonly medianWaitHours: number;
}

export interface EvaluatedRuleSummary {
  readonly ruleId: string;
  readonly ruleName: string;
  readonly fired: boolean;
  readonly reason: string;
}

export interface IntelligenceReport {
  readonly agencyId: string;
  readonly agencyName: string;
  readonly dataLabel: AgencyDataset["dataLabel"];
  readonly findings: readonly IntelligenceFinding[];
  readonly severityBreakdown: Readonly<Record<FindingSeverity, number>>;
  readonly categoryCounts: Readonly<Record<DetectionCategory, number>>;
  readonly impact: AgencyImpactSummary;
  readonly approverShares: readonly ApproverShareStat[];
  readonly rulesEvaluated: readonly EvaluatedRuleSummary[];
  readonly recommendations: readonly FindingRecommendation[];
  readonly validationWarnings: readonly ValidationWarning[];
  readonly config: IntelligenceConfig;
}

export type SimulationIntervention =
  | {
      readonly id: string;
      readonly type: "delegate_approvals";
      readonly label: string;
      readonly fromMemberId: string;
      readonly toMemberId: string;
      readonly approvalTier: "routine" | "all";
    }
  | {
      readonly id: string;
      readonly type: "add_backup_approver";
      readonly label: string;
      readonly memberId: string;
      readonly backupMemberId: string;
    }
  | {
      readonly id: string;
      readonly type: "reassign_dependencies";
      readonly label: string;
      readonly fromMemberId: string;
      readonly toMemberId: string;
      readonly maxTasks?: number;
      readonly projectIds?: readonly string[];
    };

export interface SimulationChangeExplanation {
  readonly interventionId: string;
  readonly interventionLabel: string;
  readonly summary: string;
  readonly modifiedTaskIds: readonly string[];
  readonly assumptionNote: string;
}

export interface SimulationComparison {
  readonly baseline: IntelligenceReport;
  readonly simulated: IntelligenceReport;
  readonly interventions: readonly SimulationIntervention[];
  readonly deltas: {
    readonly blockedTasks: number;
    readonly blockedHours: number;
    readonly affectedProjects: number;
    readonly capacityExposurePct: number;
    readonly totalFindings: number;
  };
  readonly resolvedFindings: readonly IntelligenceFinding[];
  readonly remainingFindings: readonly IntelligenceFinding[];
  readonly newlyIntroducedFindings: readonly IntelligenceFinding[];
  readonly newTopApprover: ApproverShareStat | null;
  readonly tasksAtRiskBefore: number;
  readonly tasksAtRiskAfter: number;
  readonly changeExplanations: readonly SimulationChangeExplanation[];
}

export type ApprovalTierFilter = ApprovalTier | "all";
