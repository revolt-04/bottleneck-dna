import assert from "node:assert/strict";
import { describe, it } from "node:test";
import {
  defaultWorkspace,
  getWorkspace,
  workspaces,
} from "../lib/data/workspaces/index.ts";
import { analyzeAgencyIntelligence } from "../lib/intelligence/metrics.ts";
import { runWhatIfSimulation } from "../lib/intelligence/simulation.ts";

function hasDependencyCycle(
  tasks: readonly { readonly id: string; readonly dependsOnTaskIds: readonly string[] }[]
): boolean {
  const adj = new Map<string, readonly string[]>(
    tasks.map((t) => [t.id, t.dependsOnTaskIds])
  );
  const state = new Map<string, 0 | 1 | 2>(); // 0=unvisited, 1=visiting, 2=done

  const dfs = (id: string): boolean => {
    state.set(id, 1);
    for (const dep of adj.get(id) ?? []) {
      const s = state.get(dep) ?? 0;
      if (s === 1) return true;
      if (s === 0 && dfs(dep)) return true;
    }
    state.set(id, 2);
    return false;
  };

  for (const task of tasks) {
    if ((state.get(task.id) ?? 0) === 0 && dfs(task.id)) {
      return true;
    }
  }
  return false;
}

describe("Five Demo Workspaces — Scenario & Integrity Verification", () => {
  it("registers exactly 5 unique workspaces and resolves each via getWorkspace()", () => {
    assert.equal(workspaces.length, 5);
    assert.equal(defaultWorkspace.slug, "founder-funnel");

    const slugs = workspaces.map((w) => w.slug);
    assert.equal(new Set(slugs).size, 5, "Expected unique slugs for all 5 workspaces");

    for (const ws of workspaces) {
      assert.equal(getWorkspace(ws.slug).slug, ws.slug);
      assert.equal(ws.city, "Mumbai");
    }
    assert.equal(getWorkspace("unknown-slug").slug, defaultWorkspace.slug);

    // Ensure zero repeated employee names across all 5 workspaces
    const allNames = workspaces.flatMap((ws) => ws.employees.map((e) => e.name));
    assert.equal(
      new Set(allNames).size,
      allNames.length,
      "Expected zero repeated employee names across all 5 workspaces"
    );
  });

  it("validates referential integrity, acyclicity, and timestamp ordering across all 5 workspaces", () => {
    for (const ws of workspaces) {
      const empIds = new Set(ws.employees.map((e) => e.id));
      const projIds = new Set(ws.projects.map((p) => p.id));
      const taskIds = new Set(ws.tasks.map((t) => t.id));

      for (const task of ws.tasks) {
        assert.ok(empIds.has(task.assigneeId), `${ws.slug}: invalid assignee ${task.assigneeId}`);
        assert.ok(projIds.has(task.projectId), `${ws.slug}: invalid project ${task.projectId}`);
        if (task.approverId) {
          assert.ok(empIds.has(task.approverId), `${ws.slug}: invalid approver ${task.approverId}`);
        }
        for (const depId of task.dependsOnTaskIds) {
          assert.ok(taskIds.has(depId), `${ws.slug}: invalid dependency ${depId}`);
        }
      }

      for (const dep of ws.dependencies) {
        assert.ok(taskIds.has(dep.fromTaskId), `${ws.slug}: invalid dep.fromTaskId ${dep.fromTaskId}`);
        assert.ok(taskIds.has(dep.toTaskId), `${ws.slug}: invalid dep.toTaskId ${dep.toTaskId}`);
      }

      for (const apr of ws.approvals) {
        assert.ok(taskIds.has(apr.taskId), `${ws.slug}: invalid apr.taskId ${apr.taskId}`);
        assert.ok(projIds.has(apr.projectId), `${ws.slug}: invalid apr.projectId ${apr.projectId}`);
        assert.ok(empIds.has(apr.approverId), `${ws.slug}: invalid apr.approverId ${apr.approverId}`);
        if (apr.decidedAt) {
          assert.ok(
            Date.parse(apr.requestedAt) <= Date.parse(apr.decidedAt),
            `${ws.slug}: requestedAt > decidedAt on ${apr.id}`
          );
        }
      }

      for (const evt of ws.events) {
        assert.ok(taskIds.has(evt.taskId), `${ws.slug}: invalid evt.taskId ${evt.taskId}`);
        assert.ok(projIds.has(evt.projectId), `${ws.slug}: invalid evt.projectId ${evt.projectId}`);
        if (evt.blockerId) {
          assert.ok(empIds.has(evt.blockerId), `${ws.slug}: invalid evt.blockerId ${evt.blockerId}`);
        }
        if (evt.endedAt) {
          assert.ok(
            Date.parse(evt.startedAt) <= Date.parse(evt.endedAt),
            `${ws.slug}: startedAt > endedAt on ${evt.id}`
          );
        }
      }

      assert.equal(
        hasDependencyCycle(ws.tasks),
        false,
        `${ws.slug}: unexpected dependency cycle detected`
      );
    }
  });

  it("1. founder-funnel: 75-80% founder share, critical approval finding, delegation <= 30% & Creative Director emerges as new top approver", () => {
    const ws = getWorkspace("founder-funnel");
    const report = analyzeAgencyIntelligence(ws);

    const founderStat = report.approverShares.find((a) => a.memberId === "nf-maya");
    assert.ok(founderStat, "Expected founder approver stat");
    assert.ok(
      founderStat.sharePct >= 75 && founderStat.sharePct <= 80,
      `Expected founder share 75-80%, got ${founderStat.sharePct}%`
    );

    const approvalFinding = report.findings.find(
      (f) => f.type === "approval_concentration"
    );
    assert.ok(approvalFinding, "Expected approval_concentration finding");
    assert.equal(approvalFinding.severity, "critical");

    const sim = runWhatIfSimulation(ws, [
      {
        id: "delegate-routine-pms",
        type: "delegate_approvals",
        label: "Delegate routine approvals to 3 PMs",
        fromMemberId: "nf-maya",
        toMemberId: "all-pms",
        approvalTier: "routine",
      },
    ]);

    const simFounderStat = sim.simulated.approverShares.find(
      (a) => a.memberId === "nf-maya"
    );
    assert.ok(simFounderStat, "Expected simulated founder stat");
    assert.ok(
      simFounderStat.sharePct <= 30,
      `Expected founder share <= 30% after delegation, got ${simFounderStat.sharePct}%`
    );
    assert.ok(sim.deltas.blockedTasks <= -10, "Expected ~11 tasks unblocked");
    assert.ok(sim.newTopApprover, "Expected simulator to report a new top approver");
    assert.equal(sim.newTopApprover.role, "Creative Director");
    assert.ok(
      sim.newlyIntroducedFindings.some((f) =>
        f.title.includes("Creative Director")
      ),
      "Expected simulator to surface emerging Creative Director bottleneck"
    );
  });

  it("2. single-point-of-failure: SPOF finding for Lead Brand Designer, 9 downstream dependents, adding backup lowers at-risk tasks", () => {
    const ws = getWorkspace("single-point-of-failure");
    const report = analyzeAgencyIntelligence(ws);

    const spof = report.findings.find(
      (f) =>
        f.type === "single_point_of_failure" &&
        f.affectedEmployee?.id === "lc-camille"
    );
    assert.ok(spof, "Expected SPOF finding for Lead Brand Designer");
    assert.equal(
      report.findings.filter((f) => f.type === "approval_concentration").length,
      0,
      "Expected no approval concentration finding on Lumen & Co"
    );

    const depFinding = report.findings.find(
      (f) =>
        f.type === "dependency_concentration" &&
        f.affectedEmployee?.id === "lc-camille"
    );
    assert.ok(depFinding, "Expected dependency concentration finding for Camille");
    assert.equal(depFinding.affectedTasks.length, 9);

    const sim = runWhatIfSimulation(ws, [
      {
        id: "add-backup-camille",
        type: "add_backup_approver",
        label: "Add Chloe as backup for Lead Brand Designer",
        memberId: "lc-camille",
        backupMemberId: "lc-chloe",
      },
    ]);
    assert.ok(
      sim.tasksAtRiskAfter < sim.tasksAtRiskBefore,
      `Expected tasks at risk to drop (${sim.tasksAtRiskBefore} -> ${sim.tasksAtRiskAfter})`
    );
  });

  it("3. repeated-blocking: Nova Skincare Launch has repeated-blocking finding with exactly 5 events within 42 days", () => {
    const ws = getWorkspace("repeated-blocking");
    const report = analyzeAgencyIntelligence(ws);

    const novaEvents = ws.events.filter((e) => e.projectId === "hs-nova");
    assert.equal(novaEvents.length, 5);

    const refMs = Date.parse(`${ws.referenceDate}T23:59:59Z`);
    const window42Ms = 42 * 24 * 60 * 60 * 1000;
    for (const evt of novaEvents) {
      const startMs = Date.parse(evt.startedAt);
      assert.ok(refMs - startMs <= window42Ms, `Event ${evt.id} outside 42-day window`);
    }

    const repeatedFinding = report.findings.find(
      (f) =>
        f.type === "repeated_blocking" &&
        f.affectedProjects.some((p) => p.name === "Nova Skincare Launch")
    );
    assert.ok(repeatedFinding, "Expected repeated-blocking finding on Nova Skincare Launch");
    assert.ok(
      repeatedFinding.evidence.some((e) => e.value.includes("5 events in 42 days"))
    );
  });

  it("4. chain-reaction: naive blocked hours = 120, merged blocked hours = 40, critical-path finding exists", () => {
    const ws = getWorkspace("chain-reaction");
    const report = analyzeAgencyIntelligence(ws);

    assert.equal(report.impact.naiveBlockedHours, 120);
    assert.equal(report.impact.mergedBlockedHours, 40);
    assert.equal(report.impact.totalBlockedHours, 40);
    assert.equal(report.impact.hasOverlappingIntervals, true);

    const criticalPath = report.findings.find(
      (f) => f.detectionRule.ruleId === "INT-F1"
    );
    assert.ok(criticalPath, "Expected critical-path finding INT-F1 on Spring Campaign");
    assert.equal(criticalPath.affectedTasks.length, 7);
  });

  it("5. healthy-control: zero Critical findings and max approver share <= 30%", () => {
    const ws = getWorkspace("healthy-control");
    const report = analyzeAgencyIntelligence(ws);

    assert.equal(report.severityBreakdown.critical, 0);
    const maxShare = report.approverShares[0]?.sharePct ?? 0;
    assert.ok(
      maxShare <= 30,
      `Expected max approver share <= 30%, got ${maxShare}%`
    );
  });
});
