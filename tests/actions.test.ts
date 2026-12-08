import assert from "node:assert/strict";
import { describe, it } from "node:test";
import { defaultWorkspace as DEMO_AGENCY_DATASET } from "../lib/data/workspaces/index.ts";
import { computeAgencyOverview } from "../lib/engine/metrics.ts";
import { buildDependencyGraph } from "../lib/graph/builder.ts";
import { DEFAULT_GRAPH_FILTERS } from "../lib/graph/types.ts";
import { buildActionItems } from "../lib/intelligence/actions.ts";
import { analyzeAgencyIntelligence } from "../lib/intelligence/metrics.ts";

describe("BOTTLENECK DNA Action Center & Single Source of Truth", () => {
  it("generates grounded, prioritized actions for every intelligence finding", () => {
    const report = analyzeAgencyIntelligence(DEMO_AGENCY_DATASET);
    const actions = buildActionItems(report);

    assert.equal(actions.length, report.findings.length);
    assert.ok(actions.length > 0);

    for (const action of actions) {
      assert.ok(action.title.length > 0);
      assert.ok(action.relatedFindingId.length > 0);
      assert.ok(action.recommendedIntervention.length > 0);
      assert.ok(action.reason.length > 0);
      assert.ok(action.expectedEffect.length > 0);
      assert.ok(action.supportingEvidence.length > 0);
      assert.ok(action.assumptions.length > 0);
      assert.ok(action.affectedProjects.length > 0);
    }

    // Critical findings map to P1 priority
    const criticalActions = actions.filter((a) => a.severity === "critical");
    assert.ok(criticalActions.length > 0);
    assert.ok(criticalActions.every((a) => a.priority === "P1"));
  });

  it("returns empty actions for an empty dataset", () => {
    const emptyReport = analyzeAgencyIntelligence({
      ...DEMO_AGENCY_DATASET,
      members: [],
      projects: [],
      tasks: [],
    });
    const actions = buildActionItems(emptyReport);
    assert.equal(actions.length, 0);
  });

  it("maintains consistent blocked tasks, blocked hours, and affected projects across Overview, Intelligence, and Graph", () => {
    const overview = computeAgencyOverview(DEMO_AGENCY_DATASET);
    const intelligence = analyzeAgencyIntelligence(DEMO_AGENCY_DATASET);
    const graph = buildDependencyGraph(
      DEMO_AGENCY_DATASET,
      intelligence,
      DEFAULT_GRAPH_FILTERS
    );

    assert.equal(
      overview.summary.blockedOrWaitingTasks,
      intelligence.impact.totalBlockedTasks
    );
    assert.equal(
      overview.summary.totalBlockedHours,
      intelligence.impact.totalBlockedHours
    );
    assert.equal(
      overview.summary.affectedProjects,
      intelligence.impact.affectedProjects
    );
    assert.equal(graph.isFocusedViewActive, true);
    assert.equal(graph.stats.projectNodes, intelligence.impact.affectedProjects);
    assert.ok(graph.stats.taskNodes >= intelligence.impact.totalBlockedTasks);
  });
});
