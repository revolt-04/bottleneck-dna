import type {
  AffectedEmployeeRef,
  DetectionCategory,
  FindingRecommendation,
} from "./types.ts";

interface RecommendationInput {
  readonly findingId: string;
  readonly category: DetectionCategory;
  readonly title: string;
  readonly affectedEmployee: AffectedEmployeeRef | null;
  readonly affectedProjectCount: number;
  readonly affectedTaskCount: number;
  readonly blockedHours: number;
  readonly evidenceSummary: readonly string[];
  readonly routineApprovalCount?: number;
  readonly approvalStageName?: string;
}

/**
 * Generates an honest, evidence-backed structural recommendation for a finding.
 * Never fabricates unsupported time-saved promises; explicitly lists assumptions.
 */
export function buildRecommendationForFinding(
  input: RecommendationInput
): FindingRecommendation {
  const roleLabel = input.affectedEmployee
    ? `${input.affectedEmployee.role} (${input.affectedEmployee.name})`
    : "the affected workflow stage";

  switch (input.category) {
    case "approval_concentration": {
      const routineNote =
        input.routineApprovalCount && input.routineApprovalCount > 0
          ? `Delegate the ${input.routineApprovalCount} routine-tier pending approvals currently routed to ${roleLabel} to Project Managers, reserving executive review for strategic and client sign-off deliverables.`
          : `Split pending approval ownership from ${roleLabel} across a secondary approver or Project Manager tier.`;

      return {
        id: `rec-${input.findingId}`,
        findingId: input.findingId,
        problem: input.title,
        suggestedAction: routineNote,
        reason: `Pending approvals are concentrated on a single approval queue across ${input.affectedProjectCount} concurrent projects, creating sequential wait times before downstream delivery can resume.`,
        expectedEffect:
          "Reduces queue concentration on a single approver and lowers wait times for routine deliverables toward existing PM review turnaround levels.",
        supportingEvidence: input.evidenceSummary,
        assumptions: [
          "Project Managers have sufficient context and brand guidelines to approve routine-tier deliverables.",
          "Actual turnaround improvement depends on PM availability and sprint review cadence.",
        ],
      };
    }

    case "dependency_concentration":
      return {
        id: `rec-${input.findingId}`,
        findingId: input.findingId,
        problem: input.title,
        suggestedAction: `Reassign a subset of upstream deliverables from ${roleLabel} to a qualified peer or split design-token lock from final polish so downstream teams can start earlier.`,
        reason: `${input.affectedTaskCount} active downstream tasks across ${input.affectedProjectCount} projects directly depend on upstream outputs from one role, amplifying any upstream pause across multiple clients.`,
        expectedEffect:
          "Distributes dependency edges across multiple roles so downstream design, motion, and web tasks are not stalled by a single upstream queue.",
        supportingEvidence: input.evidenceSummary,
        assumptions: [
          "A peer specialist is available with capacity to absorb reassigned upstream tasks without becoming a new hub.",
          "Downstream teams can begin scaffolding once baseline specs or tokens are handed off.",
        ],
      };

    case "long_waiting_times":
      return {
        id: `rec-${input.findingId}`,
        findingId: input.findingId,
        problem: input.title,
        suggestedAction: `Prioritize an immediate review or unblock check-in for the stalled task${input.affectedTaskCount > 1 ? "s" : ""} and set a formal escalation SLA when priority tasks exceed their waiting threshold.`,
        reason: `Waiting duration has exceeded the configured threshold for this task's priority and due-date window, putting ${input.affectedProjectCount} project deadline${input.affectedProjectCount === 1 ? "" : "s"} at direct risk.`,
        expectedEffect:
          "Unblocks downstream dependent work sooner and surfaces stalled deliverables before they compound near launch dates.",
        supportingEvidence: input.evidenceSummary,
        assumptions: [
          "The waiting task's upstream inputs are ready for review and not waiting on external client feedback.",
          "Escalation rules are reviewed during daily standups or PM check-ins.",
        ],
      };

    case "repeated_blocking":
      return {
        id: `rec-${input.findingId}`,
        findingId: input.findingId,
        problem: input.title,
        suggestedAction: input.approvalStageName
          ? `Redesign the "${input.approvalStageName}" stage with a lightweight checklist and delegated sign-off rules instead of routing every deliverable through the same gate.`
          : `Introduce a standardized handoff checklist and secondary reviewer to break the recurring block pattern across ${input.affectedProjectCount} projects.`,
        reason: `The same structural blocker has recurred across multiple tasks (${input.affectedTaskCount}) rather than occurring as an isolated one-off incident.`,
        expectedEffect:
          "Eliminates repeated multi-project stalls at the same handoff or approval stage in future sprints.",
        supportingEvidence: input.evidenceSummary,
        assumptions: [
          "Recurring delays stem from internal workflow structure rather than changing client scope.",
          "Team members adopt the updated handoff definition across active projects.",
        ],
      };

    case "single_point_of_failure":
      return {
        id: `rec-${input.findingId}`,
        findingId: input.findingId,
        problem: input.title,
        suggestedAction: `Assign a documented backup approver or co-owner for ${roleLabel} and run at least one shadow review cycle per sprint.`,
        reason: `${roleLabel} currently has no designated backup while controlling critical approvals or dependencies across ${input.affectedProjectCount} active projects.`,
        expectedEffect:
          "Removes single-person continuity risk during high-load weeks, PTO, or overlapping client launches.",
        supportingEvidence: input.evidenceSummary,
        assumptions: [
          "The designated backup has clear written criteria for when to approve versus escalate.",
          "Adding backup coverage splits queue volume rather than duplicating review steps.",
        ],
      };
  }
}
