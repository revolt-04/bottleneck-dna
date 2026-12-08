import assert from "node:assert/strict";
import { describe, it } from "node:test";
import {
  defaultWorkspace as DEMO_AGENCY_DATASET,
  getWorkspace,
} from "../lib/data/workspaces/index.ts";
import type { AgencyDataset } from "../lib/domain/types.ts";
import { analyzeAgencyIntelligence } from "../lib/intelligence/metrics.ts";
import { runWhatIfSimulation } from "../lib/intelligence/simulation.ts";

function deepFreeze<T>(obj: T): T {
  if (obj && typeof obj === "object" && !Object.isFrozen(obj)) {
    Object.freeze(obj);
    for (const value of Object.values(obj as Record<string, unknown>)) {
      deepFreeze(value);
    }
  }
  return obj;
}

describe("BOTTLENECK DNA Intelligence Engine", () => {
  it("detects all five bottleneck categories across demo workspaces with full evidence", () => {
    const founderReport = analyzeAgencyIntelligence(DEMO_AGENCY_DATASET);
    const spofReport = analyzeAgencyIntelligence(
      getWorkspace("single-point-of-failure")
    );
    const combinedFindings = [...founderReport.findings, ...spofReport.findings];
    const categories = new Set(combinedFindings.map((f) => f.type));

    assert.ok(categories.has("approval_concentration"), "Expected approval_concentration");
    assert.ok(categories.has("dependency_concentration"), "Expected dependency_concentration");
    assert.ok(categories.has("long_waiting_times"), "Expected long_waiting_times");
    assert.ok(categories.has("repeated_blocking"), "Expected repeated_blocking");
    assert.ok(categories.has("single_point_of_failure"), "Expected single_point_of_failure");

    for (const finding of combinedFindings) {
      assert.ok(finding.id.length > 0);
      assert.ok(finding.title.length > 0);
      assert.ok(finding.evidence.length > 0, `Missing evidence on ${finding.id}`);
      assert.ok(finding.affectedTasks.length > 0, `Missing affectedTasks on ${finding.id}`);
      assert.ok(finding.detectionRule.formula.length > 0);
      assert.ok(finding.explanation.length > 0);
      assert.ok(finding.recommendedIntervention.suggestedAction.length > 0);
      assert.ok(finding.recommendedIntervention.assumptions.length > 0);
    }
  });

  it("produces deterministic output across repeated invocations", () => {
    const run1 = analyzeAgencyIntelligence(DEMO_AGENCY_DATASET);
    const run2 = analyzeAgencyIntelligence(DEMO_AGENCY_DATASET);
    assert.deepEqual(run1, run2);
  });

  it("never double-counts blocked hours when a single task appears in multiple findings", () => {
    const report = analyzeAgencyIntelligence(DEMO_AGENCY_DATASET);

    // Confirm nf-t01 appears in multiple findings (approval concentration, long wait, SPOF)
    const findingsContainingT01 = report.findings.filter((f) =>
      f.affectedTasks.some((t) => t.id === "nf-t01")
    );
    assert.ok(
      findingsContainingT01.length >= 2,
      "Expected nf-t01 to appear in multiple findings"
    );

    // Sum of individual finding blockedHours will exceed deduplicated agency total
    const naiveSum = report.findings.reduce(
      (sum, f) => sum + f.impact.blockedHours,
      0
    );
    assert.ok(naiveSum > report.impact.totalBlockedHours);

    // Verify exact deduplicated unique-task total
    const expectedUniqueHours = DEMO_AGENCY_DATASET.tasks
      .filter(
        (t) => t.status === "blocked" || t.status === "waiting_approval"
      )
      .reduce((sum, t) => sum + t.blockedHours, 0);

    assert.equal(report.impact.totalBlockedHours, expectedUniqueHours);
    assert.equal(
      new Set(report.impact.deduplicatedTaskIds).size,
      report.impact.deduplicatedTaskIds.length
    );
  });

  it("handles an empty dataset safely without crashing or NaN values", () => {
    const empty: AgencyDataset = {
      ...DEMO_AGENCY_DATASET,
      members: [],
      projects: [],
      tasks: [],
    };
    const report = analyzeAgencyIntelligence(empty);

    assert.equal(report.findings.length, 0);
    assert.equal(report.impact.totalBlockedTasks, 0);
    assert.equal(report.impact.totalBlockedHours, 0);
    assert.equal(report.impact.capacityExposurePct, 0);
    assert.equal(Number.isNaN(report.impact.capacityExposurePct), false);
  });

  it("handles missing employees, invalid task references, and duplicate dependencies gracefully", () => {
    const firstMember = DEMO_AGENCY_DATASET.members[0];
    const firstProject = DEMO_AGENCY_DATASET.projects[0];
    assert.ok(firstMember);
    assert.ok(firstProject);

    const malformed: AgencyDataset = {
      ...DEMO_AGENCY_DATASET,
      members: [firstMember],
      projects: [firstProject],
      tasks: [
        {
          id: "t-1",
          projectId: firstProject.id,
          title: "Upstream task",
          status: "waiting_approval",
          priority: "critical",
          assigneeId: "missing-member",
          dependsOnTaskIds: ["non-existent-task", "t-1"],
          requiresApproval: true,
          approverId: "missing-approver",
          approvalTier: "routine",
          estimatedHours: 5,
          blockedHours: -10,
          approvalWaitHours: 30,
          blockedReason: "Test",
        },
        {
          id: "t-2",
          projectId: "missing-project",
          title: "Downstream task with duplicate deps",
          status: "blocked",
          priority: "high",
          assigneeId: firstMember.id,
          dependsOnTaskIds: ["t-1", "t-1", "t-1"],
          requiresApproval: false,
          approverId: null,
          approvalTier: null,
          estimatedHours: 4,
          blockedHours: 10,
          approvalWaitHours: 0,
          blockedReason: "Dup dep test",
        },
      ],
    };

    const report = analyzeAgencyIntelligence(malformed);
    const warningCodes = new Set(report.validationWarnings.map((w) => w.code));

    assert.ok(warningCodes.has("MISSING_EMPLOYEE"));
    assert.ok(warningCodes.has("INVALID_TASK_REFERENCE"));
    assert.ok(warningCodes.has("DUPLICATE_DEPENDENCY"));
    assert.ok(warningCodes.has("INVALID_PROJECT_REFERENCE"));
    assert.ok(warningCodes.has("NEGATIVE_DURATION"));
    assert.ok(report.impact.totalBlockedHours >= 0);
  });

  it("respects boundary thresholds and never flags zero waiting duration", () => {
    const boundaryDataset: AgencyDataset = {
      ...DEMO_AGENCY_DATASET,
      members: [
        {
          id: "m1",
          name: "Alex",
          role: "Founder",
          department: "Leadership",
          weeklyCapacityHours: 40,
          approvalAuthority: "founder",
          backupMemberIds: ["m2"],
        },
        {
          id: "m2",
          name: "Sam",
          role: "PM",
          department: "Project Management",
          weeklyCapacityHours: 40,
          approvalAuthority: "project_manager",
          backupMemberIds: ["m1"],
        },
      ],
      projects: [
        {
          id: "p1",
          name: "Project One",
          client: "Client A",
          status: "at_risk",
          dueDate: "2026-12-20",
          projectManagerId: "m2",
          category: "Web",
        },
      ],
      tasks: [
        {
          id: "zero-wait",
          projectId: "p1",
          title: "Zero wait task",
          status: "waiting_approval",
          priority: "critical",
          assigneeId: "m2",
          dependsOnTaskIds: [],
          requiresApproval: true,
          approverId: "m1",
          approvalTier: "routine",
          estimatedHours: 4,
          blockedHours: 0,
          approvalWaitHours: 0,
          blockedReason: null,
        },
        {
          id: "just-below",
          projectId: "p1",
          title: "Just below critical 12h threshold",
          status: "waiting_approval",
          priority: "critical",
          assigneeId: "m2",
          dependsOnTaskIds: [],
          requiresApproval: true,
          approverId: "m1",
          approvalTier: "routine",
          estimatedHours: 4,
          blockedHours: 11,
          approvalWaitHours: 11,
          blockedReason: null,
        },
        {
          id: "at-threshold",
          projectId: "p1",
          title: "Exactly at critical 12h threshold",
          status: "waiting_approval",
          priority: "critical",
          assigneeId: "m2",
          dependsOnTaskIds: [],
          requiresApproval: true,
          approverId: "m1",
          approvalTier: "routine",
          estimatedHours: 4,
          blockedHours: 12,
          approvalWaitHours: 12,
          blockedReason: null,
        },
      ],
    };

    const report = analyzeAgencyIntelligence(boundaryDataset);
    const longWaitIds = report.findings
      .filter((f) => f.type === "long_waiting_times")
      .map((f) => f.id);

    assert.equal(longWaitIds.includes("long-wait-zero-wait"), false);
    assert.equal(longWaitIds.includes("long-wait-just-below"), false);
    assert.equal(longWaitIds.includes("long-wait-at-threshold"), true);
  });

  it("runs simulation without changes with zero deltas and zero mutation", () => {
    const frozenCopy = deepFreeze(structuredClone(DEMO_AGENCY_DATASET));
    const comparison = runWhatIfSimulation(frozenCopy, []);

    assert.equal(comparison.deltas.blockedTasks, 0);
    assert.equal(comparison.deltas.blockedHours, 0);
    assert.equal(comparison.resolvedFindings.length, 0);
    assert.equal(comparison.newlyIntroducedFindings.length, 0);
    assert.deepEqual(comparison.baseline, comparison.simulated);
  });

  it("reduces blocked tasks and hours when delegating routine founder approvals without mutating baseline", () => {
    const frozenCopy = deepFreeze(structuredClone(DEMO_AGENCY_DATASET));
    const comparison = runWhatIfSimulation(frozenCopy, [
      {
        id: "delegate-routine",
        type: "delegate_approvals",
        label: "Delegate routine approvals to PM Hannah",
        fromMemberId: "nf-maya",
        toMemberId: "nf-hannah",
        approvalTier: "routine",
      },
    ]);

    assert.ok(comparison.deltas.blockedTasks < 0, "Expected fewer blocked tasks");
    assert.ok(comparison.deltas.blockedHours < 0, "Expected fewer blocked hours");
    assert.ok(comparison.resolvedFindings.length > 0, "Expected resolved findings");
    assert.ok(comparison.changeExplanations.length === 1);
  });

  it("detects a newly introduced bottleneck when reassigning all upstream dependencies onto one person", () => {
    const spofWs = getWorkspace("single-point-of-failure");
    const comparison = runWhatIfSimulation(spofWs, [
      {
        id: "overload-chloe",
        type: "reassign_dependencies",
        label: "Move all Camille upstream tasks to Chloe",
        fromMemberId: "lc-camille",
        toMemberId: "lc-chloe",
        maxTasks: 5,
      },
    ]);

    const newChloeBottleneck = comparison.newlyIntroducedFindings.find(
      (f) =>
        f.type === "dependency_concentration" &&
        f.affectedEmployee?.id === "lc-chloe"
    );

    assert.ok(
      newChloeBottleneck,
      "Expected newly introduced dependency_concentration finding on Chloe Beaulieu"
    );
  });
});
