import assert from "node:assert/strict";
import { describe, it } from "node:test";
import {
  defaultWorkspace as DEMO_AGENCY_DATASET,
  getWorkspace,
} from "../lib/data/workspaces/index.ts";
import { detectStructuralBottlenecks } from "../lib/engine/bottlenecks.ts";
import { computeAgencyOverview } from "../lib/engine/metrics.ts";
import type { AgencyDataset } from "../lib/domain/types.ts";

describe("BOTTLENECK DNA deterministic metrics engine", () => {
  it("computes every metric directly from DEMO_AGENCY_DATASET with exact formulas", () => {
    const snapshot = computeAgencyOverview(DEMO_AGENCY_DATASET);

    assert.equal(snapshot.dataset.isDemo, true);
    assert.equal(snapshot.dataset.dataLabel, "Demo data");
    assert.equal(snapshot.metrics.length, 6);

    // Manually verify against raw DEMO_AGENCY_DATASET tasks
    const stalledTasks = DEMO_AGENCY_DATASET.tasks.filter(
      (task) => task.status === "blocked" || task.status === "waiting_approval"
    );
    const expectedBlockedHours = stalledTasks.reduce(
      (sum, task) => sum + task.blockedHours,
      0
    );
    const expectedAffectedProjects = new Set(
      stalledTasks.map((task) => task.projectId)
    ).size;
    const approvalTasks = DEMO_AGENCY_DATASET.tasks.filter(
      (task) => task.requiresApproval && task.approverId !== null
    );
    const expectedAvgWait =
      Math.round(
        (approvalTasks.reduce((sum, task) => sum + task.approvalWaitHours, 0) /
          approvalTasks.length) *
          10
      ) / 10;

    const blockedTasksMetric = snapshot.metrics.find(
      (m) => m.id === "blocked-tasks"
    );
    const blockedHoursMetric = snapshot.metrics.find(
      (m) => m.id === "blocked-hours"
    );
    const affectedProjectsMetric = snapshot.metrics.find(
      (m) => m.id === "affected-projects"
    );
    const avgApprovalWaitMetric = snapshot.metrics.find(
      (m) => m.id === "avg-approval-wait"
    );

    assert.equal(blockedTasksMetric?.numericValue, stalledTasks.length);
    assert.equal(blockedHoursMetric?.numericValue, expectedBlockedHours);
    assert.equal(affectedProjectsMetric?.numericValue, expectedAffectedProjects);
    assert.equal(avgApprovalWaitMetric?.numericValue, expectedAvgWait);

    // Every metric card must expose a non-empty formula and calculation breakdown
    for (const metric of snapshot.metrics) {
      assert.ok(metric.formula.length > 0, `Missing formula on ${metric.id}`);
      assert.ok(
        metric.calculationBreakdown.length > 0,
        `Missing breakdown on ${metric.id}`
      );
    }
  });

  it("detects structural bottlenecks across demo workspaces", () => {
    const founderBottlenecks = detectStructuralBottlenecks(DEMO_AGENCY_DATASET);
    assert.ok(
      founderBottlenecks.some((b) => b.ruleId === "R-01"),
      "Expected R-01 Founder Approval Concentration"
    );

    const spofBottlenecks = detectStructuralBottlenecks(
      getWorkspace("single-point-of-failure")
    );
    assert.ok(
      spofBottlenecks.some((b) => b.ruleId === "R-02"),
      "Expected R-02 Single-Role Dependency Hub"
    );

    for (const bottleneck of [...founderBottlenecks, ...spofBottlenecks]) {
      assert.ok(bottleneck.blamelessContext.length > 0);
      assert.ok(bottleneck.evidence.length >= 3);
      assert.ok(bottleneck.affectedProjectIds.length >= 2);
    }
  });

  it("handles an empty or healthy dataset without division-by-zero errors", () => {
    const emptyDataset: AgencyDataset = {
      ...DEMO_AGENCY_DATASET,
      projects: [],
      tasks: [],
    };

    const snapshot = computeAgencyOverview(emptyDataset);

    assert.equal(snapshot.bottlenecks.length, 0);
    assert.equal(snapshot.projectImpacts.length, 0);
    for (const metric of snapshot.metrics) {
      assert.equal(Number.isNaN(metric.numericValue), false);
      assert.equal(metric.numericValue, 0);
    }
  });
});
