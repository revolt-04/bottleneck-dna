import assert from "node:assert/strict";
import { describe, it } from "node:test";
import {
  buildWorkspaceFromRows,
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
});
