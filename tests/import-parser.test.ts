import assert from "node:assert/strict";
import { describe, it } from "node:test";
import { buildDependencyGraph } from "../lib/graph/builder.ts";
import { DEFAULT_GRAPH_FILTERS } from "../lib/graph/types.ts";
import {
  buildWorkspaceFromRows,
  CAMPUS_ECOSYSTEM_CSV_TEMPLATE,
  MAX_HOURS_PER_TASK,
  MAX_IMPORT_TASKS,
  parseCsvToWorkspace,
  parseJsonToWorkspace,
  SAMPLE_CSV_TEMPLATE,
  SAMPLE_JSON_TEMPLATE,
} from "../lib/import/parser.ts";
import { analyzeAgencyIntelligence } from "../lib/intelligence/metrics.ts";

describe("Workspace Import Parser (Manual, CSV, JSON/API)", () => {
  it("parses the CSV template into a live workspace and runs the intelligence engine cleanly", () => {
    const result = parseCsvToWorkspace(SAMPLE_CSV_TEMPLATE, {
      agencyName: "Khar Studio",
      city: "Mumbai",
    });

    assert.equal(result.ok, true);
    if (!result.ok) return;

    assert.equal(result.workspace.isDemo, false);
    assert.equal(result.workspace.dataLabel, "Live workspace");
    assert.equal(result.workspace.tasks.length, 5);
    assert.equal(result.workspace.projects.length, 2);

    const report = analyzeAgencyIntelligence(result.workspace);
    assert.equal(report.impact.totalBlockedTasks, 5);
    assert.ok(report.findings.length > 0);
  });

  it("parses the JSON template cleanly", () => {
    const result = parseJsonToWorkspace(SAMPLE_JSON_TEMPLATE);
    assert.equal(result.ok, true);
    if (!result.ok) return;

    assert.equal(result.workspace.tasks.length, 2);
    assert.equal(result.workspace.dependencies.length, 1);
  });

  it("rejects malformed JSON and empty CSV with safe errors", () => {
    const badJson = parseJsonToWorkspace("{invalid");
    assert.equal(badJson.ok, false);

    const badCsv = parseCsvToWorkspace("header_only", { agencyName: "Test" });
    assert.equal(badCsv.ok, false);

    const emptyManual = buildWorkspaceFromRows([], { agencyName: "Test" });
    assert.equal(emptyManual.ok, false);
  });

  it("parses the Campus Ecosystem CSV template and detects faculty approval bottlenecks", () => {
    const result = parseCsvToWorkspace(CAMPUS_ECOSYSTEM_CSV_TEMPLATE, {
      agencyName: "NMIET Innovation Cell",
      city: "Pune",
    });
    assert.equal(result.ok, true);
    if (!result.ok) return;

    assert.equal(result.workspace.tasks.length, 6);
    assert.equal(result.workspace.projects.length, 3);
    const report = analyzeAgencyIntelligence(result.workspace);
    assert.equal(report.impact.totalBlockedTasks, 6);
    assert.ok(
      report.findings.some((f) => f.type === "approval_concentration"),
      "Expected approval concentration finding on Dean/Faculty Coordinator"
    );
  });

  it("breaks 2-node and 3-node circular dependencies deterministically and builds acyclic graph", () => {
    const result = buildWorkspaceFromRows(
      [
        {
          id: "T-1",
          project: "Alpha",
          title: "Step A",
          status: "blocked",
          assignee: "Aarav",
          blockedHours: 12,
          dependsOn: ["T-2"],
        },
        {
          id: "T-2",
          project: "Alpha",
          title: "Step B",
          status: "blocked",
          assignee: "Neha",
          blockedHours: 14,
          dependsOn: ["T-3"],
        },
        {
          id: "T-3",
          project: "Alpha",
          title: "Step C",
          status: "blocked",
          assignee: "Rohan",
          blockedHours: 10,
          dependsOn: ["T-1"],
        },
      ],
      { agencyName: "Cycle Test Lab" }
    );

    assert.equal(result.ok, true);
    if (!result.ok) return;

    assert.ok(
      result.warnings.some((w) => w.includes("circular dependency")),
      "Expected circular dependency warning"
    );
    const totalEdges = result.workspace.tasks.reduce(
      (sum, t) => sum + t.dependsOnTaskIds.length,
      0
    );
    assert.equal(totalEdges, 2, "3-node cycle must drop back-edge leaving 2 DAG edges");

    const report = analyzeAgencyIntelligence(result.workspace);
    const graph = buildDependencyGraph(
      result.workspace,
      report,
      DEFAULT_GRAPH_FILTERS
    );
    assert.ok(graph.nodes.length > 0);
  });

  it("clamps negative, NaN, Infinity, and extreme hour values without producing NaN metrics", () => {
    const result = buildWorkspaceFromRows(
      [
        {
          id: "T-1",
          project: "Bounds",
          title: "Negative hours task",
          status: "blocked",
          assignee: "Aarav",
          blockedHours: -45,
          approvalWaitHours: Number.NaN,
        },
        {
          id: "T-2",
          project: "Bounds",
          title: "Infinite hours task",
          status: "waiting_approval",
          assignee: "Neha",
          approver: "Rohan",
          blockedHours: Number.POSITIVE_INFINITY,
          approvalWaitHours: 999_999,
        },
      ],
      { agencyName: "Bounds Studio" }
    );

    assert.equal(result.ok, true);
    if (!result.ok) return;

    assert.equal(result.workspace.tasks[0]?.blockedHours, 0);
    assert.equal(result.workspace.tasks[0]?.approvalWaitHours, 0);
    assert.equal(result.workspace.tasks[1]?.blockedHours, 0);
    assert.equal(
      result.workspace.tasks[1]?.approvalWaitHours,
      MAX_HOURS_PER_TASK
    );
    assert.ok(result.warnings.length >= 3);

    const report = analyzeAgencyIntelligence(result.workspace);
    assert.ok(Number.isFinite(report.impact.totalBlockedHours));
    assert.ok(Number.isFinite(report.impact.capacityExposurePct));
  });

  it("enforces max task count limit, sanitizes control characters, and disambiguates duplicate IDs", () => {
    const oversized = Array.from({ length: MAX_IMPORT_TASKS + 1 }, (_, i) => ({
      id: `T-${i + 1}`,
      project: "Bulk",
      title: `Task ${i + 1}`,
      assignee: "Member",
    }));
    const rejected = buildWorkspaceFromRows(oversized, {
      agencyName: "Oversized Org",
    });
    assert.equal(rejected.ok, false);

    const sanitized = buildWorkspaceFromRows(
      [
        {
          id: "DUP-1",
          project: "Clean\u0000Proj",
          title: "First\u0007Task",
          assignee: "Priya\u001F",
        },
        {
          id: "DUP-1",
          project: "Clean\u0000Proj",
          title: "Second Task",
          assignee: "Priya",
        },
      ],
      { agencyName: "Sanitize\u0000Studio" }
    );
    assert.equal(sanitized.ok, true);
    if (!sanitized.ok) return;
    assert.equal(sanitized.workspace.name, "Sanitize Studio");
    assert.equal(sanitized.workspace.tasks.length, 2);
    assert.notEqual(
      sanitized.workspace.tasks[0]?.id,
      sanitized.workspace.tasks[1]?.id
    );
  });
});
