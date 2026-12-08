import type { AgencyDataset } from "../domain/types.ts";
import { runAllDetectors } from "./detector.ts";
import { computeAgencyImpact } from "./impact.ts";
import {
  mergeIntelligenceConfig,
  roundOneDecimal,
  validateAndNormalizeDataset,
} from "./rules.ts";
import type {
  ApproverShareStat,
  DetectionCategory,
  EvaluatedRuleSummary,
  FindingSeverity,
  IntelligenceConfig,
  IntelligenceReport,
  ValidatedDataset,
} from "./types.ts";

function computeMedian(values: readonly number[]): number {
  if (values.length === 0) return 0;
  const sorted = [...values].sort((a, b) => a - b);
  const mid = Math.floor(sorted.length / 2);
  const raw =
    sorted.length % 2 === 1
      ? sorted[mid]!
      : (sorted[mid - 1]! + sorted[mid]!) / 2;
  return roundOneDecimal(raw);
}

function computeApproverShares(validated: ValidatedDataset): ApproverShareStat[] {
  const rawApprovals = validated.source.approvals ?? [];
  const counts = new Map<string, number[]>();

  if (rawApprovals.length > 0) {
    for (const apr of rawApprovals) {
      if (!validated.memberById.has(apr.approverId)) continue;
      const list = counts.get(apr.approverId) ?? [];
      list.push(Math.max(0, apr.waitHours));
      counts.set(apr.approverId, list);
    }
  } else {
    for (const task of validated.tasks) {
      if (!task.requiresApproval || !task.approverId) continue;
      if (!validated.memberById.has(task.approverId)) continue;
      const list = counts.get(task.approverId) ?? [];
      list.push(Math.max(0, task.approvalWaitHours));
      counts.set(task.approverId, list);
    }
  }

  let total = 0;
  for (const list of counts.values()) total += list.length;
  if (total === 0) return [];

  const stats: ApproverShareStat[] = [];
  for (const [memberId, waits] of counts.entries()) {
    const member = validated.memberById.get(memberId)!;
    stats.push({
      memberId,
      name: member.name,
      role: member.role,
      approvalCount: waits.length,
      sharePct: roundOneDecimal((waits.length / total) * 100),
      medianWaitHours: computeMedian(waits),
    });
  }

  return stats.sort(
    (a, b) => b.approvalCount - a.approvalCount || a.memberId.localeCompare(b.memberId)
  );
}

/**
 * Primary deterministic entry point for the BOTTLENECK DNA Intelligence Engine.
 * Validates inputs, runs all detection categories, aggregates deduplicated &
 * interval-merged impact metrics, and returns a fully explainable report.
 */
export function analyzeAgencyIntelligence(
  dataset: AgencyDataset,
  configOverrides?: Partial<IntelligenceConfig>
): IntelligenceReport {
  const effectiveOverrides: Partial<IntelligenceConfig> = {
    ...(dataset.referenceDate ? { referenceDateIso: dataset.referenceDate } : {}),
    ...configOverrides,
  };
  const config = mergeIntelligenceConfig(effectiveOverrides);
  const validated = validateAndNormalizeDataset(dataset);
  const findings = runAllDetectors(validated, config);
  const impact = computeAgencyImpact(validated);
  const approverShares = computeApproverShares(validated);

  const severityBreakdown: Record<FindingSeverity, number> = {
    critical: 0,
    high: 0,
    medium: 0,
    low: 0,
  };

  const categoryCounts: Record<DetectionCategory, number> = {
    approval_concentration: 0,
    dependency_concentration: 0,
    long_waiting_times: 0,
    repeated_blocking: 0,
    single_point_of_failure: 0,
  };

  for (const finding of findings) {
    severityBreakdown[finding.severity] += 1;
    categoryCounts[finding.type] += 1;
  }

  const maxApproverShare = approverShares[0]?.sharePct ?? 0;

  const rulesEvaluated: EvaluatedRuleSummary[] = [
    {
      ruleId: "INT-A1",
      ruleName: "Approval Concentration",
      fired: categoryCounts.approval_concentration > 0,
      reason:
        categoryCounts.approval_concentration > 0
          ? "Triggered: single role exceeded pending approval concentration threshold."
          : `Clear: highest approver share is ${maxApproverShare}% (balanced across ${approverShares.length} approvers).`,
    },
    {
      ruleId: "INT-B1 / INT-F1",
      ruleName: "Dependency Concentration & Critical-Path Chains",
      fired: categoryCounts.dependency_concentration > 0,
      reason:
        categoryCounts.dependency_concentration > 0
          ? "Triggered: high single-role dependency coupling or stalled multi-step chain detected."
          : "Clear: no role holds excessive downstream dependencies and no long chain is stalled.",
    },
    {
      ruleId: "INT-C1",
      ruleName: "Long Waiting Times",
      fired: categoryCounts.long_waiting_times > 0,
      reason:
        categoryCounts.long_waiting_times > 0
          ? `Triggered: ${categoryCounts.long_waiting_times} stalled task(s) exceeded priority wait thresholds.`
          : "Clear: all active tasks and approvals are within healthy turnaround thresholds.",
    },
    {
      ruleId: "INT-D1–D4",
      ruleName: "Repeated Blocking",
      fired: categoryCounts.repeated_blocking > 0,
      reason:
        categoryCounts.repeated_blocking > 0
          ? "Triggered: recurring multi-task or multi-week block pattern detected."
          : "Clear: no recurring block stage, role, or project stall pattern detected.",
    },
    {
      ruleId: "INT-E1",
      ruleName: "Single Points of Failure",
      fired: categoryCounts.single_point_of_failure > 0,
      reason:
        categoryCounts.single_point_of_failure > 0
          ? "Triggered: critical role with zero backup coverage exposed across multiple projects."
          : "Clear: all critical roles and approvers have designated backup coverage.",
    },
  ];

  return {
    agencyId: dataset.agencyId,
    agencyName: dataset.agencyName,
    dataLabel: dataset.dataLabel,
    findings,
    severityBreakdown,
    categoryCounts,
    impact,
    approverShares,
    rulesEvaluated,
    recommendations: findings.map((finding) => finding.recommendedIntervention),
    validationWarnings: validated.warnings,
    config,
  };
}
