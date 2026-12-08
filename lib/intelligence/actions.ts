import type {
  AffectedEmployeeRef,
  AffectedProjectRef,
  DetectionCategory,
  FindingSeverity,
  IntelligenceReport,
} from "./types.ts";

export type ActionStatus = "open" | "planned" | "completed" | "dismissed";

export type ActionPriority = "P1" | "P2" | "P3" | "P4";

export interface ActionItem {
  readonly id: string;
  readonly title: string;
  readonly relatedFindingId: string;
  readonly relatedFindingTitle: string;
  readonly ruleId: string;
  readonly category: DetectionCategory;
  readonly severity: FindingSeverity;
  readonly priority: ActionPriority;
  readonly priorityLabel: string;
  readonly supportingEvidence: readonly string[];
  readonly recommendedIntervention: string;
  readonly reason: string;
  readonly expectedEffect: string;
  readonly assumptions: readonly string[];
  readonly affectedEmployees: readonly AffectedEmployeeRef[];
  readonly affectedProjects: readonly AffectedProjectRef[];
  readonly blockedTasksImpact: number;
  readonly blockedHoursImpact: number;
}

const PRIORITY_BY_SEVERITY: Record<
  FindingSeverity,
  { priority: ActionPriority; label: string }
> = {
  critical: { priority: "P1", label: "P1 — Immediate" },
  high: { priority: "P2", label: "P2 — This Sprint" },
  medium: { priority: "P3", label: "P3 — Planned" },
  low: { priority: "P4", label: "P4 — Monitor" },
};

function buildActionTitle(
  category: DetectionCategory,
  employeeRole: string | null,
  fallbackTitle: string
): string {
  switch (category) {
    case "approval_concentration":
      return employeeRole
        ? `Delegate routine approvals from ${employeeRole}`
        : "Delegate concentrated pending approvals";
    case "dependency_concentration":
      return employeeRole
        ? `Redistribute upstream dependencies from ${employeeRole}`
        : "Redistribute concentrated task dependencies";
    case "single_point_of_failure":
      return employeeRole
        ? `Assign backup approver / co-owner for ${employeeRole}`
        : "Assign backup coverage for single point of failure";
    case "repeated_blocking":
      return employeeRole
        ? `Break recurring handoff blocks at ${employeeRole}`
        : "Redesign recurring approval stage gate";
    case "long_waiting_times":
      return `Escalate stalled task: ${fallbackTitle.split(" has waited")[0]?.replace(/^"|"$/g, "") ?? fallbackTitle}`;
  }
}

/**
 * Deterministically derives prioritized Action Center items directly from
 * Phase 2 IntelligenceReport findings. Every action is backed by real evidence.
 */
export function buildActionItems(report: IntelligenceReport): ActionItem[] {
  return report.findings.map((finding) => {
    const prio = PRIORITY_BY_SEVERITY[finding.severity];
    const employees = finding.affectedEmployee
      ? [finding.affectedEmployee]
      : [];

    return {
      id: `act-${finding.id}`,
      title: buildActionTitle(
        finding.type,
        finding.affectedEmployee?.role ?? null,
        finding.title
      ),
      relatedFindingId: finding.id,
      relatedFindingTitle: finding.title,
      ruleId: finding.detectionRule.ruleId,
      category: finding.type,
      severity: finding.severity,
      priority: prio.priority,
      priorityLabel: prio.label,
      supportingEvidence: finding.recommendedIntervention.supportingEvidence,
      recommendedIntervention: finding.recommendedIntervention.suggestedAction,
      reason: finding.recommendedIntervention.reason,
      expectedEffect: finding.recommendedIntervention.expectedEffect,
      assumptions: finding.recommendedIntervention.assumptions,
      affectedEmployees: employees,
      affectedProjects: finding.affectedProjects,
      blockedTasksImpact: finding.impact.blockedTasks,
      blockedHoursImpact: finding.impact.blockedHours,
    };
  });
}
