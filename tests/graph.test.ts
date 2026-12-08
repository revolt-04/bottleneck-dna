import assert from "node:assert/strict";
import { describe, it } from "node:test";
import {
  defaultWorkspace as DEMO_AGENCY_DATASET,
  getWorkspace,
} from "../lib/data/workspaces/index.ts";
import type { AgencyDataset } from "../lib/domain/types.ts";
import {
  buildDependencyGraph,
  computeGraphHighlights,
  getEmployeeNodeId,
  getTaskNodeId,
} from "../lib/graph/builder.ts";
import { DEFAULT_GRAPH_FILTERS } from "../lib/graph/types.ts";
import { analyzeAgencyIntelligence } from "../lib/intelligence/metrics.ts";

describe("BOTTLENECK DNA Interactive Dependency Graph Engine", () => {
  const report = analyzeAgencyIntelligence(DEMO_AGENCY_DATASET);

  it("maps every node to valid dataset entities and every edge to existing nodes", () => {
    const graph = buildDependencyGraph(
      DEMO_AGENCY_DATASET,
      report,
      DEFAULT_GRAPH_FILTERS
    );

    const memberIds = new Set(DEMO_AGENCY_DATASET.members.map((m) => m.id));
    const taskIds = new Set(DEMO_AGENCY_DATASET.tasks.map((t) => t.id));
    const projectIds = new Set(DEMO_AGENCY_DATASET.projects.map((p) => p.id));

    assert.ok(graph.stats.employeeNodes > 0);
    assert.ok(graph.stats.approvalNodes > 0);
    assert.ok(graph.stats.taskNodes > 0);
    assert.ok(graph.stats.projectNodes > 0);

    // Every node maps to real data and has unique non-overlapping coordinates
    const seenPositions = new Set<string>();
    for (const node of graph.nodes) {
      const posKey = `${node.position.x},${node.position.y}`;
      assert.equal(
        seenPositions.has(posKey),
        false,
        `Overlapping node position at ${posKey}`
      );
      seenPositions.add(posKey);

      if (node.details.kind === "employee") {
        assert.ok(memberIds.has(node.details.memberId));
      } else if (node.details.kind === "task") {
        assert.ok(taskIds.has(node.details.taskId));
        assert.ok(projectIds.has(node.details.projectId));
      } else if (node.details.kind === "project") {
        assert.ok(projectIds.has(node.details.projectId));
      } else if (node.details.kind === "approval") {
        assert.ok(memberIds.has(node.details.approverId));
      }
    }

    // Every edge references existing nodes and all 4 edge types are present
    const edgeKinds = new Set<string>();
    for (const edge of graph.edges) {
      assert.ok(
        graph.nodeById.has(edge.source),
        `Dangling edge source ${edge.source}`
      );
      assert.ok(
        graph.nodeById.has(edge.target),
        `Dangling edge target ${edge.target}`
      );
      edgeKinds.add(edge.kind);
    }

    assert.ok(edgeKinds.has("assigned_to"));
    assert.ok(edgeKinds.has("depends_on"));
    assert.ok(edgeKinds.has("requires_approval_from"));
    assert.ok(edgeKinds.has("blocks"));
  });

  it("filters accurately by project, employee, severity, blocked status, and edge type", () => {
    const solsticeOnly = buildDependencyGraph(DEMO_AGENCY_DATASET, report, {
      ...DEFAULT_GRAPH_FILTERS,
      projectId: "nf-p1",
    });
    assert.equal(solsticeOnly.stats.projectNodes, 1);
    assert.ok(
      solsticeOnly.nodes
        .filter((n) => n.details.kind === "task")
        .every((n) => n.details.kind === "task" && n.details.projectId === "nf-p1")
    );

    const blockedOnly = buildDependencyGraph(DEMO_AGENCY_DATASET, report, {
      ...DEFAULT_GRAPH_FILTERS,
      blockedOnly: true,
    });
    assert.ok(
      blockedOnly.nodes
        .filter((n) => n.details.kind === "task")
        .every(
          (n) =>
            n.details.kind === "task" &&
            (n.details.status === "blocked" ||
              n.details.status === "waiting_approval")
        )
    );

    const blocksEdgesOnly = buildDependencyGraph(DEMO_AGENCY_DATASET, report, {
      ...DEFAULT_GRAPH_FILTERS,
      edgeTypes: ["blocks"],
    });
    assert.ok(blocksEdgesOnly.edges.length > 0);
    assert.ok(blocksEdgesOnly.edges.every((e) => e.kind === "blocks"));

    const mayaGraph = buildDependencyGraph(DEMO_AGENCY_DATASET, report, {
      ...DEFAULT_GRAPH_FILTERS,
      employeeId: "nf-maya",
    });
    assert.ok(mayaGraph.nodeById.has(getEmployeeNodeId("nf-maya")));
    assert.ok(mayaGraph.stats.taskNodes > 0);
  });

  it("highlights upstream dependencies, downstream affected nodes, and Phase 2 findings", () => {
    const graph = buildDependencyGraph(
      DEMO_AGENCY_DATASET,
      report,
      DEFAULT_GRAPH_FILTERS
    );

    const t01NodeId = getTaskNodeId("nf-t01");
    const taskHighlights = computeGraphHighlights(graph, t01NodeId, null);

    assert.equal(taskHighlights.selectedNodeId, t01NodeId);
    assert.ok(taskHighlights.upstreamNodeIds.size > 0, "Expected upstream nodes for nf-t01");
    assert.ok(taskHighlights.downstreamNodeIds.size > 0, "Expected downstream nodes for nf-t01");
    assert.ok(taskHighlights.highlightedEdgeIds.size > 0);

    const approvalFinding = report.findings.find(
      (f) => f.type === "approval_concentration"
    );
    assert.ok(approvalFinding);
    const findingHighlights = computeGraphHighlights(
      graph,
      null,
      approvalFinding
    );
    assert.ok(findingHighlights.findingNodeIds.size >= 4);
    assert.ok(findingHighlights.highlightedEdgeIds.size >= 3);
  });

  it("returns clean empty graph states for empty datasets or non-matching filters", () => {
    const emptyDataset: AgencyDataset = {
      ...DEMO_AGENCY_DATASET,
      members: [],
      projects: [],
      tasks: [],
    };
    const emptyReport = analyzeAgencyIntelligence(emptyDataset);
    const emptyGraph = buildDependencyGraph(
      emptyDataset,
      emptyReport,
      DEFAULT_GRAPH_FILTERS
    );

    assert.equal(emptyGraph.nodes.length, 0);
    assert.equal(emptyGraph.edges.length, 0);

    const healthyWs = getWorkspace("healthy-control");
    const healthyReport = analyzeAgencyIntelligence(healthyWs);
    const noMatchGraph = buildDependencyGraph(healthyWs, healthyReport, {
      ...DEFAULT_GRAPH_FILTERS,
      blockedOnly: true,
    });
    assert.equal(noMatchGraph.nodes.length, 0);
    assert.equal(noMatchGraph.edges.length, 0);
  });
});
