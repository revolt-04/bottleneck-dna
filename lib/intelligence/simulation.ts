import type {
  AgencyDataset,
  ApprovalRecord,
  Task,
  TeamMember,
} from "../domain/types.ts";
import { analyzeAgencyIntelligence } from "./metrics.ts";
import { roundOneDecimal } from "./rules.ts";
import type {
  IntelligenceConfig,
  IntelligenceFinding,
  SimulationChangeExplanation,
  SimulationComparison,
  SimulationIntervention,
} from "./types.ts";

interface MutableMember {
  id: string;
  name: string;
  role: string;
  department: TeamMember["department"];
  weeklyCapacityHours: number;
  approvalAuthority: TeamMember["approvalAuthority"];
  backupMemberIds: string[];
}

interface MutableTask {
  id: string;
  projectId: string;
  title: string;
  status: Task["status"];
  priority?: Task["priority"];
  dueDate?: Task["dueDate"];
  assigneeId: string;
  dependsOnTaskIds: string[];
  requiresApproval: boolean;
  approverId: string | null;
  approvalTier: Task["approvalTier"];
  approvalStage?: Task["approvalStage"];
  estimatedHours: number;
  blockedHours: number;
  approvalWaitHours: number;
  blockedReason: string | null;
}

interface MutableApproval {
  id: string;
  taskId: string;
  projectId: string;
  approverId: string;
  type: ApprovalRecord["type"];
  stage: string;
  status: ApprovalRecord["status"];
  requestedAt: string;
  decidedAt: string | null;
  waitHours: number;
}

interface MutableEvent {
  id: string;
  taskId: string;
  projectId: string;
  stage: string;
  blockerId: string | null;
  startedAt: string;
  endedAt: string | null;
  durationHours: number;
  reason: string;
}

interface MutableDataset {
  agencyId: string;
  agencyName: string;
  agencyType: string;
  teamSize: number;
  reportingWindowLabel: string;
  isDemo: boolean;
  dataLabel: AgencyDataset["dataLabel"];
  lastUpdatedIso: string;
  referenceDate?: string;
  members: MutableMember[];
  projects: AgencyDataset["projects"];
  tasks: MutableTask[];
  approvals: MutableApproval[];
  events: MutableEvent[];
}

function cloneDataset(dataset: AgencyDataset): MutableDataset {
  return {
    ...dataset,
    members: dataset.members.map((member) => ({
      ...member,
      backupMemberIds: [...(member.backupMemberIds ?? [])],
    })),
    projects: dataset.projects.map((project) => ({ ...project })),
    tasks: dataset.tasks.map((task) => ({
      ...task,
      dependsOnTaskIds: [...task.dependsOnTaskIds],
    })),
    approvals: (dataset.approvals ?? []).map((apr) => ({ ...apr })),
    events: (dataset.events ?? []).map((evt) => ({ ...evt })),
  };
}

function getEmpiricalApprovalWaitHours(
  tasks: readonly MutableTask[],
  memberId: string,
  fallbackHours = 6
): { hours: number; empirical: boolean } {
  const memberApprovals = tasks.filter(
    (task) =>
      task.requiresApproval &&
      task.approverId === memberId &&
      task.approvalWaitHours > 0
  );
  if (memberApprovals.length === 0) {
    return { hours: fallbackHours, empirical: false };
  }
  const avg =
    memberApprovals.reduce((sum, task) => sum + task.approvalWaitHours, 0) /
    memberApprovals.length;
  return { hours: roundOneDecimal(avg), empirical: true };
}

function countTasksAtRiskWithoutBackup(dataset: AgencyDataset): number {
  const memberById = new Map(dataset.members.map((m) => [m.id, m]));
  const atRiskTaskIds = new Set<string>();

  for (const member of dataset.members) {
    const validBackups = (member.backupMemberIds ?? []).filter(
      (id) => id !== member.id && memberById.has(id)
    );
    if (validBackups.length > 0) continue;

    const ownedActive = dataset.tasks.filter(
      (t) => t.status !== "completed" && t.assigneeId === member.id
    );
    const ownedIds = new Set(ownedActive.map((t) => t.id));
    for (const t of ownedActive) atRiskTaskIds.add(t.id);

    for (const t of dataset.tasks) {
      if (t.status === "completed") continue;
      if (t.approverId === member.id && t.requiresApproval) {
        atRiskTaskIds.add(t.id);
      }
      if (t.dependsOnTaskIds.some((depId) => ownedIds.has(depId))) {
        atRiskTaskIds.add(t.id);
      }
    }
  }

  return atRiskTaskIds.size;
}

/**
 * Runs a deterministic What-If simulation against a deep clone of the dataset.
 * Never mutates the original dataset; returns a full baseline-vs-simulated diff
 * including resolved, remaining, newly introduced bottlenecks, and new top approver.
 */
export function runWhatIfSimulation(
  dataset: AgencyDataset,
  interventions: readonly SimulationIntervention[],
  configOverrides?: Partial<IntelligenceConfig>
): SimulationComparison {
  const baseline = analyzeAgencyIntelligence(dataset, configOverrides);
  const tasksAtRiskBefore = countTasksAtRiskWithoutBackup(dataset);

  if (interventions.length === 0) {
    return {
      baseline,
      simulated: baseline,
      interventions: [],
      deltas: {
        blockedTasks: 0,
        blockedHours: 0,
        affectedProjects: 0,
        capacityExposurePct: 0,
        totalFindings: 0,
      },
      resolvedFindings: [],
      remainingFindings: baseline.findings,
      newlyIntroducedFindings: [],
      newTopApprover: null,
      tasksAtRiskBefore,
      tasksAtRiskAfter: tasksAtRiskBefore,
      changeExplanations: [],
    };
  }

  const cloned = cloneDataset(dataset);
  const memberById = new Map(cloned.members.map((m) => [m.id, m]));
  const changeExplanations: SimulationChangeExplanation[] = [];

  for (const intervention of interventions) {
    if (intervention.type === "delegate_approvals") {
      const fromMember = memberById.get(intervention.fromMemberId);
      const isDistributeToPms = intervention.toMemberId === "all-pms";
      const pmTargets = cloned.members.filter(
        (m) => m.approvalAuthority === "project_manager" && m.id !== intervention.fromMemberId
      );
      const singleTarget = memberById.get(intervention.toMemberId);
      const targets = isDistributeToPms
        ? pmTargets
        : singleTarget && singleTarget.id !== fromMember?.id
          ? [singleTarget]
          : [];

      if (!fromMember || targets.length === 0) {
        changeExplanations.push({
          interventionId: intervention.id,
          interventionLabel: intervention.label,
          summary:
            "Skipped delegation because source or target role was missing or identical.",
          modifiedTaskIds: [],
          assumptionNote: "No dataset records were altered.",
        });
        continue;
      }

      const waitEstimate = getEmpiricalApprovalWaitHours(
        cloned.tasks,
        targets[0]!.id,
        6
      );
      const modifiedTaskIds: string[] = [];
      const taskById = new Map(cloned.tasks.map((task) => [task.id, task]));
      let rrIndex = 0;

      for (const task of cloned.tasks) {
        if (
          task.status !== "waiting_approval" ||
          !task.requiresApproval ||
          task.approverId !== fromMember.id
        ) {
          continue;
        }
        if (
          intervention.approvalTier === "routine" &&
          task.approvalTier !== "routine"
        ) {
          continue;
        }

        const chosenTarget = targets[rrIndex % targets.length]!;
        rrIndex += 1;

        task.approverId = chosenTarget.id;
        task.approvalWaitHours = waitEstimate.hours;
        if (task.approvalTier === "routine") {
          task.approvalStage = "PM Routine Review";
        }

        const hasIncompleteUpstream = task.dependsOnTaskIds.some((depId) => {
          const dep = taskById.get(depId);
          return dep && dep.status !== "completed";
        });

        if (
          intervention.approvalTier === "routine" &&
          waitEstimate.hours <= 8 &&
          !hasIncompleteUpstream
        ) {
          task.status = "in_progress";
          task.blockedHours = 0;
          task.blockedReason = null;
        } else {
          task.blockedHours = Math.min(task.blockedHours, waitEstimate.hours);
        }

        modifiedTaskIds.push(task.id);
      }

      // Also update historical & pending ApprovalRecord[] so agency-wide approver shares reflect the policy change
      let aprIdx = 0;
      for (const apr of cloned.approvals) {
        if (apr.approverId !== fromMember.id) continue;
        if (
          intervention.approvalTier === "routine" &&
          apr.type !== "routine"
        ) {
          continue;
        }
        const chosenTarget = targets[aprIdx % targets.length]!;
        aprIdx += 1;
        apr.approverId = chosenTarget.id;
        apr.waitHours = waitEstimate.hours;
        if (apr.type === "routine") {
          apr.stage = "PM Routine Review";
          apr.status = "approved";
        }
      }

      const targetLabel = isDistributeToPms
        ? `${targets.length} Project Managers (${targets.map((t) => t.name).join(", ")})`
        : `${targets[0]!.name} (${targets[0]!.role})`;

      changeExplanations.push({
        interventionId: intervention.id,
        interventionLabel: intervention.label,
        summary: `Delegated ${modifiedTaskIds.length} pending ${intervention.approvalTier === "routine" ? "routine " : ""}approval${modifiedTaskIds.length === 1 ? "" : "s"} (and ${aprIdx} total approval records) from ${fromMember.name} to ${targetLabel}.`,
        modifiedTaskIds,
        assumptionNote: waitEstimate.empirical
          ? `Estimated turnaround uses target empirical average (${waitEstimate.hours}h).`
          : `Used baseline turnaround assumption of ${waitEstimate.hours}h for delegated approvals.`,
      });
      continue;
    }

    if (intervention.type === "add_backup_approver") {
      const primary = memberById.get(intervention.memberId);
      const backup = memberById.get(intervention.backupMemberId);
      if (!primary || !backup || primary.id === backup.id) {
        changeExplanations.push({
          interventionId: intervention.id,
          interventionLabel: intervention.label,
          summary:
            "Skipped backup assignment because primary and backup roles were missing or identical.",
          modifiedTaskIds: [],
          assumptionNote: "No dataset records were altered.",
        });
        continue;
      }

      if (!primary.backupMemberIds.includes(backup.id)) {
        primary.backupMemberIds.push(backup.id);
      }

      // Split alternating pending approvals to the new backup
      const pendingOwned = cloned.tasks
        .filter(
          (task) =>
            task.status === "waiting_approval" &&
            task.requiresApproval &&
            task.approverId === primary.id
        )
        .sort((a, b) => a.id.localeCompare(b.id));

      const modifiedTaskIds: string[] = [];
      pendingOwned.forEach((task, idx) => {
        if (idx % 2 === 1 || pendingOwned.length === 1) {
          task.approverId = backup.id;
          task.approvalWaitHours = roundOneDecimal(task.approvalWaitHours * 0.5);
          task.blockedHours = roundOneDecimal(task.blockedHours * 0.5);
          modifiedTaskIds.push(task.id);
        }
      });

      // Also reduce blocked wait on downstream tasks stalled behind those approvals & split recurring stage events
      const movedPendingSet = new Set(modifiedTaskIds);
      for (const task of cloned.tasks) {
        if (
          task.status === "blocked" &&
          task.dependsOnTaskIds.some((depId) => movedPendingSet.has(depId))
        ) {
          task.blockedHours = roundOneDecimal(task.blockedHours * 0.5);
        }
      }

      let recoveredEventHours = 0;
      cloned.events.forEach((evt, idx) => {
        if (evt.blockerId === primary.id && idx % 2 === 1) {
          const saved = roundOneDecimal(evt.durationHours * 0.5);
          evt.durationHours = roundOneDecimal(evt.durationHours - saved);
          evt.blockerId = backup.id;
          recoveredEventHours += saved;
        }
      });

      const recoveredDays = roundOneDecimal(recoveredEventHours / 24);
      changeExplanations.push({
        interventionId: intervention.id,
        interventionLabel: intervention.label,
        summary: `Assigned ${backup.name} (${backup.role}) as backup for ${primary.name} (${primary.role})${modifiedTaskIds.length > 0 ? `, sharing ${modifiedTaskIds.length} pending approval(s)` : ""}${recoveredDays > 0 ? ` and recovering ~${recoveredDays} blocked days on recurring reviews` : ""}.`,
        modifiedTaskIds,
        assumptionNote:
          "Assumes backup reviewer has documented approval criteria and absorbs half of peak queue volume.",
      });
      continue;
    }

    if (intervention.type === "reassign_dependencies") {
      const fromMember = memberById.get(intervention.fromMemberId);
      const toMember = memberById.get(intervention.toMemberId);
      if (!fromMember || !toMember || fromMember.id === toMember.id) {
        changeExplanations.push({
          interventionId: intervention.id,
          interventionLabel: intervention.label,
          summary:
            "Skipped dependency reassignment because source and target roles were missing or identical.",
          modifiedTaskIds: [],
          assumptionNote: "No dataset records were altered.",
        });
        continue;
      }

      const upstreamTaskIds = new Set<string>();
      for (const task of cloned.tasks) {
        if (task.status === "completed") continue;
        for (const depId of task.dependsOnTaskIds) {
          upstreamTaskIds.add(depId);
        }
      }

      const candidateUpstreamTasks = cloned.tasks
        .filter((task) => {
          if (task.assigneeId !== fromMember.id) return false;
          if (!upstreamTaskIds.has(task.id)) return false;
          if (
            intervention.projectIds &&
            intervention.projectIds.length > 0 &&
            !intervention.projectIds.includes(task.projectId)
          ) {
            return false;
          }
          return true;
        })
        .sort((a, b) => a.id.localeCompare(b.id));

      const limit =
        intervention.maxTasks ??
        Math.max(1, Math.ceil(candidateUpstreamTasks.length / 2));
      const tasksToMove = candidateUpstreamTasks.slice(0, limit);
      const movedIds = new Set(tasksToMove.map((task) => task.id));

      for (const task of tasksToMove) {
        task.assigneeId = toMember.id;
      }

      const targetUpstreamCount = cloned.tasks.filter(
        (task) => task.assigneeId === toMember.id && upstreamTaskIds.has(task.id)
      ).length;

      if (targetUpstreamCount <= 2 && movedIds.size > 0) {
        for (const task of cloned.tasks) {
          if (
            task.status === "blocked" &&
            task.dependsOnTaskIds.some((depId) => movedIds.has(depId))
          ) {
            task.blockedHours = roundOneDecimal(task.blockedHours * 0.65);
          }
        }
      }

      changeExplanations.push({
        interventionId: intervention.id,
        interventionLabel: intervention.label,
        summary: `Reassigned ${tasksToMove.length} upstream dependency task${tasksToMove.length === 1 ? "" : "s"} from ${fromMember.name} (${fromMember.role}) to ${toMember.name} (${toMember.role}).`,
        modifiedTaskIds: Array.from(movedIds),
        assumptionNote:
          targetUpstreamCount <= 2
            ? `Assumes ${toMember.name} can parallelize reassigned upstream work, reducing downstream wait on affected tasks by 35%.`
            : `${toMember.name} now owns ${targetUpstreamCount} upstream dependency hubs; newly introduced concentration risks were evaluated.`,
      });
    }
  }

  const simulated = analyzeAgencyIntelligence(cloned, configOverrides);
  const tasksAtRiskAfter = countTasksAtRiskWithoutBackup(cloned);

  const baselineTopApprover = baseline.approverShares[0] ?? null;
  const simulatedTopApprover = simulated.approverShares[0] ?? null;
  const newTopApprover =
    simulatedTopApprover &&
    baselineTopApprover &&
    simulatedTopApprover.memberId !== baselineTopApprover.memberId
      ? simulatedTopApprover
      : null;

  const baselineIds = new Set(baseline.findings.map((finding) => finding.id));
  const simulatedIds = new Set(simulated.findings.map((finding) => finding.id));

  const resolvedFindings = baseline.findings.filter(
    (finding) => !simulatedIds.has(finding.id)
  );
  const remainingFindings = simulated.findings.filter((finding) =>
    baselineIds.has(finding.id)
  );
  const newlyIntroducedFindings: IntelligenceFinding[] =
    simulated.findings.filter((finding) => !baselineIds.has(finding.id));

  // Surface a clear "new bottleneck emerges" finding when delegation shifts the #1 top approver to another role
  if (
    newTopApprover &&
    !newlyIntroducedFindings.some(
      (f) => f.affectedEmployee?.id === newTopApprover.memberId
    )
  ) {
    const emergedId = `emerged-top-approver-${newTopApprover.memberId}`;
    newlyIntroducedFindings.push({
      id: emergedId,
      title: `A new bottleneck emerges: ${newTopApprover.role} (${newTopApprover.name}) is now the top approver (${newTopApprover.sharePct}%)`,
      type: "approval_concentration",
      severity: "medium",
      affectedEmployee: {
        id: newTopApprover.memberId,
        name: newTopApprover.name,
        role: newTopApprover.role,
        department:
          memberById.get(newTopApprover.memberId)?.department ?? "Leadership",
        hasBackup:
          (memberById.get(newTopApprover.memberId)?.backupMemberIds.length ??
            0) > 0,
      },
      evidence: [
        {
          label: "New #1 approval share",
          value: `${newTopApprover.sharePct}% (${newTopApprover.approvalCount} approvals)`,
        },
        {
          label: "Previous #1 approver",
          value: `${baselineTopApprover?.role ?? "Founder"} (${baselineTopApprover?.sharePct ?? 0}%)`,
        },
        {
          label: "Median wait",
          value: `${newTopApprover.medianWaitHours}h`,
        },
        {
          label: "Watch status",
          value: "Monitor queue growth",
        },
      ],
      detectionRule: {
        ruleId: "SIM-NEW-1",
        ruleName: "Emerging Top Approver Shift",
        category: "approval_concentration",
        thresholdSummary:
          "Triggered in simulation when delegation shifts #1 approval volume to a different role",
        formula: "TopApprover(simulated) ≠ TopApprover(baseline)",
        calculation: `Top approver shifted from ${baselineTopApprover?.role} (${baselineTopApprover?.sharePct}%) to ${newTopApprover.role} (${newTopApprover.sharePct}%)`,
        severityRationale:
          "Medium: relieving the founder shifts strategic approval concentration onto the next highest-volume role.",
      },
      affectedProjects: [],
      affectedTasks: [],
      impact: {
        blockedTasks: 0,
        blockedHours: 0,
        affectedProjects: 0,
        employeesInvolved: 1,
        capacityExposurePct: 0,
        formula: `New top approver owns ${newTopApprover.approvalCount} approvals (${newTopApprover.sharePct}%)`,
      },
      explanation: `After delegating routine approvals, ${newTopApprover.name} (${newTopApprover.role}) becomes the new highest-volume approver at ${newTopApprover.sharePct}%. Monitor this role so strategic creative reviews do not become the next queue bottleneck.`,
      recommendedIntervention: {
        id: `rec-${emergedId}`,
        findingId: emergedId,
        problem: `Approval volume shifted to ${newTopApprover.role}`,
        suggestedAction: `Ensure ${newTopApprover.role} has a documented backup reviewer for peak launch weeks.`,
        reason:
          "Relieving one approval funnel often shifts relative concentration to the next senior reviewer.",
        expectedEffect:
          "Keeps strategic review turnaround under 8 hours as project volume scales.",
        supportingEvidence: [
          `New top approver: ${newTopApprover.name} (${newTopApprover.sharePct}%)`,
        ],
        assumptions: [
          "Strategic creative review volume remains steady across upcoming sprints.",
        ],
      },
    });
  }

  return {
    baseline,
    simulated,
    interventions,
    deltas: {
      blockedTasks:
        simulated.impact.totalBlockedTasks - baseline.impact.totalBlockedTasks,
      blockedHours: roundOneDecimal(
        simulated.impact.totalBlockedHours - baseline.impact.totalBlockedHours
      ),
      affectedProjects:
        simulated.impact.affectedProjects - baseline.impact.affectedProjects,
      capacityExposurePct: roundOneDecimal(
        simulated.impact.capacityExposurePct -
          baseline.impact.capacityExposurePct
      ),
      totalFindings: simulated.findings.length - baseline.findings.length,
    },
    resolvedFindings,
    remainingFindings,
    newlyIntroducedFindings,
    newTopApprover,
    tasksAtRiskBefore,
    tasksAtRiskAfter,
    changeExplanations,
  };
}
