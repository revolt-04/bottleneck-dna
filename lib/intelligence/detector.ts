import type { TeamMember } from "../domain/types.ts";
import {
  computeFindingImpact,
  deduplicateTasks,
  getEffectiveTaskBlockedHours,
  isTaskStalled,
} from "./impact.ts";
import { buildRecommendationForFinding } from "./recommendations.ts";
import {
  classifySeverity,
  roundOneDecimal,
  SEVERITY_ORDER,
} from "./rules.ts";
import type {
  AffectedEmployeeRef,
  AffectedProjectRef,
  AffectedTaskRef,
  IntelligenceConfig,
  IntelligenceFinding,
  NormalizedTask,
  ValidatedDataset,
} from "./types.ts";

function toEmployeeRef(
  member: TeamMember | undefined,
  validated: ValidatedDataset
): AffectedEmployeeRef | null {
  if (!member) return null;
  const validBackups = (member.backupMemberIds ?? []).filter(
    (id) => id !== member.id && validated.memberById.has(id)
  );
  return {
    id: member.id,
    name: member.name,
    role: member.role,
    department: member.department,
    hasBackup: validBackups.length > 0,
  };
}

function toProjectRefs(
  tasks: readonly NormalizedTask[],
  validated: ValidatedDataset
): AffectedProjectRef[] {
  const seen = new Set<string>();
  const refs: AffectedProjectRef[] = [];
  for (const task of tasks) {
    if (seen.has(task.projectId)) continue;
    const project = validated.projectById.get(task.projectId);
    if (!project) continue;
    seen.add(task.projectId);
    refs.push({
      id: project.id,
      name: project.name,
      client: project.client,
      dueDate: project.dueDate,
    });
  }
  return refs.sort((a, b) => a.id.localeCompare(b.id));
}

function toTaskRefs(tasks: readonly NormalizedTask[]): AffectedTaskRef[] {
  return deduplicateTasks(tasks)
    .map((task) => ({
      id: task.id,
      projectId: task.projectId,
      title: task.title,
      status: task.status,
      priority: task.priority,
      blockedHours: task.blockedHours,
      approvalWaitHours: task.approvalWaitHours,
    }))
    .sort((a, b) => a.id.localeCompare(b.id));
}

function getDaysUntilDue(
  dueDateIso: string | undefined,
  referenceDateIso: string
): number | null {
  if (!dueDateIso) return null;
  const dueMs = Date.parse(`${dueDateIso}T00:00:00Z`);
  const refMs = Date.parse(`${referenceDateIso}T00:00:00Z`);
  if (Number.isNaN(dueMs) || Number.isNaN(refMs)) return null;
  return Math.round((dueMs - refMs) / (1000 * 60 * 60 * 24));
}

function buildDownstreamMap(
  tasks: readonly NormalizedTask[]
): Map<string, NormalizedTask[]> {
  const downstreamByTaskId = new Map<string, NormalizedTask[]>();
  for (const task of tasks) {
    for (const depId of task.dependsOnTaskIds) {
      const list = downstreamByTaskId.get(depId) ?? [];
      list.push(task);
      downstreamByTaskId.set(depId, list);
    }
  }
  return downstreamByTaskId;
}

/**
 * Category A: Approval Concentration
 * Detects employees who control a disproportionately large percentage of pending approvals.
 */
export function detectApprovalConcentration(
  validated: ValidatedDataset,
  config: IntelligenceConfig
): IntelligenceFinding[] {
  const pendingApprovals = validated.tasks.filter(
    (task) =>
      task.status === "waiting_approval" &&
      task.requiresApproval &&
      task.approverId !== null &&
      validated.memberById.has(task.approverId)
  );

  if (pendingApprovals.length === 0) return [];

  const downstreamByTaskId = buildDownstreamMap(validated.tasks);
  const byApprover = new Map<string, NormalizedTask[]>();
  for (const task of pendingApprovals) {
    const approverId = task.approverId as string;
    const list = byApprover.get(approverId) ?? [];
    list.push(task);
    byApprover.set(approverId, list);
  }

  const findings: IntelligenceFinding[] = [];
  const totalPending = pendingApprovals.length;

  for (const [approverId, ownedPending] of byApprover.entries()) {
    const sharePct = roundOneDecimal((ownedPending.length / totalPending) * 100);
    if (
      ownedPending.length < config.approvalConcentration.minPendingApprovals ||
      sharePct < config.approvalConcentration.minSharePct
    ) {
      continue;
    }

    const member = validated.memberById.get(approverId);
    const employeeRef = toEmployeeRef(member, validated);
    const dependentTasks = deduplicateTasks(
      ownedPending.flatMap((task) => downstreamByTaskId.get(task.id) ?? [])
    );
    const scopeTasks = deduplicateTasks([...ownedPending, ...dependentTasks]);
    const criticalDependentCount = scopeTasks.filter(
      (task) => task.priority === "critical" || task.priority === "high"
    ).length;
    const routinePendingCount = ownedPending.filter(
      (task) => task.approvalTier === "routine"
    ).length;
    const avgWaitHours = roundOneDecimal(
      ownedPending.reduce((sum, task) => sum + task.approvalWaitHours, 0) /
        ownedPending.length
    );

    const affectedProjects = toProjectRefs(scopeTasks, validated);
    const impact = computeFindingImpact(validated, scopeTasks);
    const severityEval = classifySeverity({
      concentrationPct: sharePct,
      criticalTasksCount: criticalDependentCount,
      affectedProjectsCount: affectedProjects.length,
      blockedHours: impact.blockedHours,
      hasNoBackup: employeeRef ? !employeeRef.hasBackup : false,
    });

    const id = `approval-concentration-${approverId}`;
    const title = `${employeeRef?.role ?? approverId} holds ${sharePct}% of all pending approvals`;
    const evidence = [
      {
        label: "Pending approvals owned",
        value: `${ownedPending.length} of ${totalPending} (${sharePct}%)`,
      },
      {
        label: "Routine-tier in queue",
        value: `${routinePendingCount} routine deliverables`,
      },
      {
        label: "Avg. approval wait",
        value: `${avgWaitHours}h`,
      },
      {
        label: "High/critical exposure",
        value: `${criticalDependentCount} tasks across ${affectedProjects.length} projects`,
      },
    ];

    findings.push({
      id,
      title,
      type: "approval_concentration",
      severity: severityEval.severity,
      affectedEmployee: employeeRef,
      evidence,
      detectionRule: {
        ruleId: "INT-A1",
        ruleName: "Approval Concentration",
        category: "approval_concentration",
        thresholdSummary: `≥ ${config.approvalConcentration.minPendingApprovals} pending approvals and ≥ ${config.approvalConcentration.minSharePct}% of agency pending queue`,
        formula:
          "(Pending Approvals Assigned to Role ÷ Total Pending Approvals) × 100",
        calculation: `(${ownedPending.length} ÷ ${totalPending}) × 100 = ${sharePct}% (${dependentTasks.length} downstream dependent tasks)`,
        severityRationale: severityEval.rationale,
      },
      affectedProjects,
      affectedTasks: toTaskRefs(scopeTasks),
      impact,
      explanation: `${employeeRef?.name ?? approverId} (${employeeRef?.role ?? "Approver"}) is assigned ${ownedPending.length} of ${totalPending} pending approvals (${sharePct}%) spanning ${affectedProjects.length} projects, including ${routinePendingCount} routine deliverables. Because approvals funnel through a single queue, downstream tasks wait an average of ${avgWaitHours}h before work can advance.`,
      recommendedIntervention: buildRecommendationForFinding({
        findingId: id,
        category: "approval_concentration",
        title,
        affectedEmployee: employeeRef,
        affectedProjectCount: affectedProjects.length,
        affectedTaskCount: scopeTasks.length,
        blockedHours: impact.blockedHours,
        routineApprovalCount: routinePendingCount,
        evidenceSummary: evidence.map((e) => `${e.label}: ${e.value}`),
      }),
    });
  }

  return findings;
}

/**
 * Category B: Dependency Concentration
 * Identifies employees who are upstream dependencies for an unusually high number
 * of active tasks or projects.
 */
export function detectDependencyConcentration(
  validated: ValidatedDataset,
  config: IntelligenceConfig
): IntelligenceFinding[] {
  const activeTasks = validated.tasks.filter(
    (task) => task.status !== "completed"
  );

  const dependentTasksByOwner = new Map<string, NormalizedTask[]>();
  let totalDependencyEdges = 0;

  for (const task of activeTasks) {
    for (const upstreamId of task.dependsOnTaskIds) {
      const upstreamTask = validated.taskById.get(upstreamId);
      if (!upstreamTask || !validated.memberById.has(upstreamTask.assigneeId)) {
        continue;
      }
      totalDependencyEdges += 1;
      const list = dependentTasksByOwner.get(upstreamTask.assigneeId) ?? [];
      list.push(task);
      dependentTasksByOwner.set(upstreamTask.assigneeId, list);
    }
  }

  if (totalDependencyEdges === 0) return [];

  const findings: IntelligenceFinding[] = [];

  for (const [ownerId, rawDependentTasks] of dependentTasksByOwner.entries()) {
    const uniqueDependents = deduplicateTasks(rawDependentTasks);
    const edgeSharePct = roundOneDecimal(
      (rawDependentTasks.length / totalDependencyEdges) * 100
    );

    if (
      uniqueDependents.length <
        config.dependencyConcentration.minDependentTasks ||
      edgeSharePct < config.dependencyConcentration.minSharePct
    ) {
      continue;
    }

    const member = validated.memberById.get(ownerId);
    const employeeRef = toEmployeeRef(member, validated);
    const affectedProjects = toProjectRefs(uniqueDependents, validated);
    const criticalCount = uniqueDependents.filter(
      (task) => task.priority === "critical" || task.priority === "high"
    ).length;
    const impact = computeFindingImpact(validated, uniqueDependents);
    const severityEval = classifySeverity({
      concentrationPct: edgeSharePct,
      criticalTasksCount: criticalCount,
      affectedProjectsCount: affectedProjects.length,
      blockedHours: impact.blockedHours,
      hasNoBackup: employeeRef ? !employeeRef.hasBackup : false,
    });

    const id = `dependency-concentration-${ownerId}`;
    const title = `${uniqueDependents.length} active tasks depend on ${employeeRef?.role ?? ownerId}`;
    const evidence = [
      {
        label: "Dependent active tasks",
        value: `${uniqueDependents.length} tasks (${impact.blockedTasks} stalled)`,
      },
      {
        label: "Dependency edge share",
        value: `${rawDependentTasks.length} of ${totalDependencyEdges} (${edgeSharePct}%)`,
      },
      {
        label: "Affected projects",
        value: `${affectedProjects.length} projects`,
      },
      {
        label: "Critical/high tasks",
        value: `${criticalCount} tasks`,
      },
    ];

    findings.push({
      id,
      title,
      type: "dependency_concentration",
      severity: severityEval.severity,
      affectedEmployee: employeeRef,
      evidence,
      detectionRule: {
        ruleId: "INT-B1",
        ruleName: "Dependency Concentration",
        category: "dependency_concentration",
        thresholdSummary: `≥ ${config.dependencyConcentration.minDependentTasks} active dependent tasks and ≥ ${config.dependencyConcentration.minSharePct}% of active dependency edges`,
        formula:
          "(Active Dependency Edges Pointing to Role ÷ Total Active Dependency Edges) × 100",
        calculation: `(${rawDependentTasks.length} ÷ ${totalDependencyEdges}) × 100 = ${edgeSharePct}% (${uniqueDependents.length} unique tasks across ${affectedProjects.length} projects)`,
        severityRationale: severityEval.rationale,
      },
      affectedProjects,
      affectedTasks: toTaskRefs(uniqueDependents),
      impact,
      explanation: `${uniqueDependents.length} active downstream tasks across ${affectedProjects.length} projects cannot progress until upstream work owned by ${employeeRef?.name ?? ownerId} (${employeeRef?.role ?? "Owner"}) clears. This reflects high structural coupling to a single role rather than individual output speed.`,
      recommendedIntervention: buildRecommendationForFinding({
        findingId: id,
        category: "dependency_concentration",
        title,
        affectedEmployee: employeeRef,
        affectedProjectCount: affectedProjects.length,
        affectedTaskCount: uniqueDependents.length,
        blockedHours: impact.blockedHours,
        evidenceSummary: evidence.map((e) => `${e.label}: ${e.value}`),
      }),
    });
  }

  return findings;
}

/**
 * Category C: Long Waiting Times
 * Detects stalled tasks waiting beyond priority-adjusted configurable thresholds.
 */
export function detectLongWaitingTimes(
  validated: ValidatedDataset,
  config: IntelligenceConfig
): IntelligenceFinding[] {
  const downstreamByTaskId = buildDownstreamMap(validated.tasks);
  const findings: IntelligenceFinding[] = [];

  for (const task of validated.tasks) {
    if (!isTaskStalled(task)) continue;

    const waitingHours =
      task.status === "waiting_approval" && task.approvalWaitHours > 0
        ? task.approvalWaitHours
        : getEffectiveTaskBlockedHours(task);

    if (waitingHours <= 0) continue;

    const thresholdHours =
      task.priority === "critical"
        ? config.longWaitingTimes.criticalPriorityThresholdHours
        : task.priority === "high"
          ? config.longWaitingTimes.highPriorityThresholdHours
          : config.longWaitingTimes.defaultThresholdHours;

    if (waitingHours < thresholdHours) continue;

    const downstreamTasks = (downstreamByTaskId.get(task.id) ?? []).filter(
      (downstream) => downstream.status !== "completed"
    );
    const scopeTasks = deduplicateTasks([task, ...downstreamTasks]);
    const daysUntilDue = getDaysUntilDue(task.dueDate, config.referenceDateIso);
    const isUrgentDue =
      daysUntilDue !== null &&
      daysUntilDue <= config.longWaitingTimes.urgentDueWithinDays;

    const ownerId =
      task.status === "waiting_approval" && task.approverId
        ? task.approverId
        : task.assigneeId;
    const employeeRef = toEmployeeRef(
      validated.memberById.get(ownerId),
      validated
    );
    const affectedProjects = toProjectRefs(scopeTasks, validated);
    const impact = computeFindingImpact(validated, scopeTasks);
    const severityEval = classifySeverity({
      criticalTasksCount:
        task.priority === "critical" ||
        downstreamTasks.some((d) => d.priority === "critical")
          ? 1
          : 0,
      affectedProjectsCount: affectedProjects.length,
      blockedHours: impact.blockedHours,
      overdueOrUrgent: isUrgentDue,
    });

    const id = `long-wait-${task.id}`;
    const title = `"${task.title}" has waited ${waitingHours}h (${task.priority} priority)`;
    const dueLabel =
      daysUntilDue === null
        ? "No due date"
        : daysUntilDue < 0
          ? `Overdue by ${Math.abs(daysUntilDue)}d`
          : `Due in ${daysUntilDue}d (${task.dueDate})`;

    const evidence = [
      {
        label: "Waiting duration",
        value: `${waitingHours}h (threshold: ${thresholdHours}h)`,
      },
      {
        label: "Status & priority",
        value: `${task.status.replace("_", " ")} · ${task.priority}`,
      },
      {
        label: "Schedule window",
        value: dueLabel,
      },
      {
        label: "Downstream impact",
        value: `${downstreamTasks.length} dependent task${downstreamTasks.length === 1 ? "" : "s"}`,
      },
    ];

    findings.push({
      id,
      title,
      type: "long_waiting_times",
      severity: severityEval.severity,
      affectedEmployee: employeeRef,
      evidence,
      detectionRule: {
        ruleId: "INT-C1",
        ruleName: "Long Waiting Time",
        category: "long_waiting_times",
        thresholdSummary: `Waiting ≥ ${thresholdHours}h for ${task.priority}-priority tasks`,
        formula: `task.waitingHours ≥ threshold(${task.priority})`,
        calculation: `${waitingHours}h ≥ ${thresholdHours}h (+${roundOneDecimal(waitingHours - thresholdHours)}h over threshold; ${downstreamTasks.length} downstream tasks)`,
        severityRationale: severityEval.rationale,
      },
      affectedProjects,
      affectedTasks: toTaskRefs(scopeTasks),
      impact,
      explanation: `Task "${task.title}" (${task.priority} priority, ${dueLabel.toLowerCase()}) has waited ${waitingHours}h in ${task.status.replace("_", " ")} status, exceeding the ${thresholdHours}h threshold by ${roundOneDecimal(waitingHours - thresholdHours)}h${downstreamTasks.length > 0 ? ` and delaying ${downstreamTasks.length} downstream task${downstreamTasks.length === 1 ? "" : "s"}` : ""}.`,
      recommendedIntervention: buildRecommendationForFinding({
        findingId: id,
        category: "long_waiting_times",
        title,
        affectedEmployee: employeeRef,
        affectedProjectCount: affectedProjects.length,
        affectedTaskCount: scopeTasks.length,
        blockedHours: impact.blockedHours,
        evidenceSummary: evidence.map((e) => `${e.label}: ${e.value}`),
      }),
    });
  }

  return findings;
}

/**
 * Category D: Repeated Blocking
 * Identifies genuine recurring patterns across multiple tasks/projects:
 * 1) Same person repeatedly blocking tasks across projects
 * 2) Same approval stage repeatedly delaying tasks across projects
 * 3) Same project experiencing repeated dependency delays
 */
export function detectRepeatedBlocking(
  validated: ValidatedDataset,
  config: IntelligenceConfig
): IntelligenceFinding[] {
  const findings: IntelligenceFinding[] = [];

  // D1: Same approval stage repeatedly causing delays across >= 2 projects
  const waitingByStage = new Map<string, NormalizedTask[]>();
  for (const task of validated.tasks) {
    if (task.status !== "waiting_approval") continue;
    const stage = task.approvalStage?.trim();
    if (!stage) continue;
    const list = waitingByStage.get(stage) ?? [];
    list.push(task);
    waitingByStage.set(stage, list);
  }

  for (const [stageName, stageTasks] of waitingByStage.entries()) {
    const affectedProjects = toProjectRefs(stageTasks, validated);
    if (
      stageTasks.length < config.repeatedBlocking.minRecurringEvents ||
      affectedProjects.length < config.repeatedBlocking.minDistinctProjects
    ) {
      continue;
    }

    const impact = computeFindingImpact(validated, stageTasks);
    const criticalCount = stageTasks.filter(
      (task) => task.priority === "critical" || task.priority === "high"
    ).length;
    const severityEval = classifySeverity({
      criticalTasksCount: criticalCount,
      affectedProjectsCount: affectedProjects.length,
      blockedHours: impact.blockedHours,
    });

    const slug = stageName.toLowerCase().replace(/[^a-z0-9]+/g, "-");
    const id = `repeated-blocking-stage-${slug}`;
    const title = `Approval stage "${stageName}" repeatedly delays ${stageTasks.length} tasks`;
    const avgWait = roundOneDecimal(
      stageTasks.reduce((sum, task) => sum + task.approvalWaitHours, 0) /
        stageTasks.length
    );

    const evidence = [
      {
        label: "Recurring delays",
        value: `${stageTasks.length} waiting tasks`,
      },
      {
        label: "Projects affected",
        value: `${affectedProjects.length} distinct projects`,
      },
      {
        label: "Avg. stage wait",
        value: `${avgWait}h`,
      },
      {
        label: "Deduplicated blocked hours",
        value: `${impact.blockedHours}h`,
      },
    ];

    findings.push({
      id,
      title,
      type: "repeated_blocking",
      severity: severityEval.severity,
      affectedEmployee: null,
      evidence,
      detectionRule: {
        ruleId: "INT-D1",
        ruleName: "Repeated Blocking — Approval Stage",
        category: "repeated_blocking",
        thresholdSummary: `≥ ${config.repeatedBlocking.minRecurringEvents} stalled tasks at the same approval stage across ≥ ${config.repeatedBlocking.minDistinctProjects} projects`,
        formula:
          "Count(waiting_approval tasks per approvalStage) ≥ 3 AND Count(distinct projects) ≥ 2",
        calculation: `${stageTasks.length} tasks at "${stageName}" across ${affectedProjects.length} projects (avg wait ${avgWait}h)`,
        severityRationale: severityEval.rationale,
      },
      affectedProjects,
      affectedTasks: toTaskRefs(stageTasks),
      impact,
      explanation: `The "${stageName}" approval stage is a recurring bottleneck, currently holding ${stageTasks.length} tasks across ${affectedProjects.length} separate projects with an average wait of ${avgWait}h.`,
      recommendedIntervention: buildRecommendationForFinding({
        findingId: id,
        category: "repeated_blocking",
        title,
        affectedEmployee: null,
        affectedProjectCount: affectedProjects.length,
        affectedTaskCount: stageTasks.length,
        blockedHours: impact.blockedHours,
        approvalStageName: stageName,
        evidenceSummary: evidence.map((e) => `${e.label}: ${e.value}`),
      }),
    });
  }

  // D2: Same person/role repeatedly blocking downstream tasks across >= 2 projects
  const blockedDownstreamByBlocker = new Map<string, NormalizedTask[]>();
  for (const task of validated.tasks) {
    if (task.status !== "blocked") continue;
    const blockerIdsForTask = new Set<string>();
    for (const depId of task.dependsOnTaskIds) {
      const upstream = validated.taskById.get(depId);
      if (
        upstream &&
        upstream.status !== "completed" &&
        validated.memberById.has(upstream.assigneeId)
      ) {
        blockerIdsForTask.add(upstream.assigneeId);
      }
    }
    for (const blockerId of blockerIdsForTask) {
      const list = blockedDownstreamByBlocker.get(blockerId) ?? [];
      list.push(task);
      blockedDownstreamByBlocker.set(blockerId, list);
    }
  }

  for (const [blockerId, blockedTasksRaw] of blockedDownstreamByBlocker.entries()) {
    const blockedTasks = deduplicateTasks(blockedTasksRaw);
    const affectedProjects = toProjectRefs(blockedTasks, validated);
    if (
      blockedTasks.length < config.repeatedBlocking.minRecurringEvents ||
      affectedProjects.length < config.repeatedBlocking.minDistinctProjects
    ) {
      continue;
    }

    const employeeRef = toEmployeeRef(
      validated.memberById.get(blockerId),
      validated
    );
    const impact = computeFindingImpact(validated, blockedTasks);
    const criticalCount = blockedTasks.filter(
      (task) => task.priority === "critical" || task.priority === "high"
    ).length;
    const severityEval = classifySeverity({
      criticalTasksCount: criticalCount,
      affectedProjectsCount: affectedProjects.length,
      blockedHours: impact.blockedHours,
      hasNoBackup: employeeRef ? !employeeRef.hasBackup : false,
    });

    const id = `repeated-blocking-role-${blockerId}`;
    const title = `Upstream work at ${employeeRef?.role ?? blockerId} repeatedly blocks ${blockedTasks.length} tasks`;
    const evidence = [
      {
        label: "Blocked downstream tasks",
        value: `${blockedTasks.length} tasks`,
      },
      {
        label: "Projects affected",
        value: `${affectedProjects.length} distinct projects`,
      },
      {
        label: "Blocked hours",
        value: `${impact.blockedHours}h`,
      },
      {
        label: "High/critical blocked",
        value: `${criticalCount} tasks`,
      },
    ];

    findings.push({
      id,
      title,
      type: "repeated_blocking",
      severity: severityEval.severity,
      affectedEmployee: employeeRef,
      evidence,
      detectionRule: {
        ruleId: "INT-D2",
        ruleName: "Repeated Blocking — Upstream Role",
        category: "repeated_blocking",
        thresholdSummary: `≥ ${config.repeatedBlocking.minRecurringEvents} blocked downstream tasks waiting on the same upstream role across ≥ ${config.repeatedBlocking.minDistinctProjects} projects`,
        formula:
          "Count(blocked tasks waiting on incomplete upstream role) ≥ 3 across ≥ 2 projects",
        calculation: `${blockedTasks.length} blocked tasks across ${affectedProjects.length} projects waiting on ${employeeRef?.role ?? blockerId}`,
        severityRationale: severityEval.rationale,
      },
      affectedProjects,
      affectedTasks: toTaskRefs(blockedTasks),
      impact,
      explanation: `Incomplete upstream deliverables owned by ${employeeRef?.name ?? blockerId} (${employeeRef?.role ?? "Owner"}) are repeatedly blocking ${blockedTasks.length} downstream tasks across ${affectedProjects.length} projects (${impact.blockedHours}h stalled).`,
      recommendedIntervention: buildRecommendationForFinding({
        findingId: id,
        category: "repeated_blocking",
        title,
        affectedEmployee: employeeRef,
        affectedProjectCount: affectedProjects.length,
        affectedTaskCount: blockedTasks.length,
        blockedHours: impact.blockedHours,
        evidenceSummary: evidence.map((e) => `${e.label}: ${e.value}`),
      }),
    });
  }

  // D3: Same project experiencing repeated dependency delays
  const blockedByProject = new Map<string, NormalizedTask[]>();
  for (const task of validated.tasks) {
    if (task.status === "blocked" && task.dependsOnTaskIds.length > 0) {
      const list = blockedByProject.get(task.projectId) ?? [];
      list.push(task);
      blockedByProject.set(task.projectId, list);
    }
  }

  for (const [projectId, projectBlockedTasks] of blockedByProject.entries()) {
    if (
      projectBlockedTasks.length <
      config.repeatedBlocking.minProjectDependencyDelays
    ) {
      continue;
    }

    const project = validated.projectById.get(projectId);
    if (!project) continue;

    const affectedProjects = toProjectRefs(projectBlockedTasks, validated);
    const impact = computeFindingImpact(validated, projectBlockedTasks);
    const criticalCount = projectBlockedTasks.filter(
      (task) => task.priority === "critical" || task.priority === "high"
    ).length;
    const severityEval = classifySeverity({
      criticalTasksCount: criticalCount,
      affectedProjectsCount: 1,
      blockedHours: impact.blockedHours,
    });

    const id = `repeated-blocking-project-${projectId}`;
    const title = `${project.name} has ${projectBlockedTasks.length} repeated dependency delays`;
    const evidence = [
      {
        label: "Dependency-blocked tasks",
        value: `${projectBlockedTasks.length} tasks`,
      },
      {
        label: "Blocked hours",
        value: `${impact.blockedHours}h`,
      },
      {
        label: "Due date",
        value: project.dueDate,
      },
      {
        label: "Client",
        value: project.client,
      },
    ];

    findings.push({
      id,
      title,
      type: "repeated_blocking",
      severity: severityEval.severity,
      affectedEmployee: null,
      evidence,
      detectionRule: {
        ruleId: "INT-D3",
        ruleName: "Repeated Blocking — Project Dependency Chain",
        category: "repeated_blocking",
        thresholdSummary: `≥ ${config.repeatedBlocking.minProjectDependencyDelays} dependency-blocked tasks within the same project`,
        formula:
          "Count(blocked tasks with upstream dependencies per project) ≥ 3",
        calculation: `${projectBlockedTasks.length} dependency-blocked tasks in "${project.name}" (${impact.blockedHours}h blocked)`,
        severityRationale: severityEval.rationale,
      },
      affectedProjects,
      affectedTasks: toTaskRefs(projectBlockedTasks),
      impact,
      explanation: `"${project.name}" is experiencing repeated cascading dependency delays with ${projectBlockedTasks.length} tasks blocked simultaneously (${impact.blockedHours}h stalled) ahead of its ${project.dueDate} deadline.`,
      recommendedIntervention: buildRecommendationForFinding({
        findingId: id,
        category: "repeated_blocking",
        title,
        affectedEmployee: null,
        affectedProjectCount: 1,
        affectedTaskCount: projectBlockedTasks.length,
        blockedHours: impact.blockedHours,
        evidenceSummary: evidence.map((e) => `${e.label}: ${e.value}`),
      }),
    });
  }

  // D4: Event-history repeated blocking on the same project & stage within 42 days
  const refMs = Date.parse(`${config.referenceDateIso}T23:59:59Z`);
  const window42DaysMs = 42 * 24 * 60 * 60 * 1000;
  const recentEvents = (validated.source.events ?? []).filter((evt) => {
    const startMs = Date.parse(evt.startedAt);
    if (Number.isNaN(startMs) || Number.isNaN(refMs)) return false;
    return startMs <= refMs && refMs - startMs <= window42DaysMs;
  });

  const eventsByProjectStage = new Map<
    string,
    {
      projectId: string;
      stage: string;
      events: typeof recentEvents;
    }
  >();

  for (const evt of recentEvents) {
    if (!validated.projectById.has(evt.projectId)) continue;
    const key = `${evt.projectId}::${evt.stage}`;
    const existing = eventsByProjectStage.get(key);
    if (existing) {
      existing.events.push(evt);
    } else {
      eventsByProjectStage.set(key, {
        projectId: evt.projectId,
        stage: evt.stage,
        events: [evt],
      });
    }
  }

  for (const group of eventsByProjectStage.values()) {
    if (group.events.length < 4) continue;
    const project = validated.projectById.get(group.projectId)!;
    const linkedTasks = group.events
      .map((e) => validated.taskById.get(e.taskId))
      .filter((t): t is NormalizedTask => t !== undefined);
    if (linkedTasks.length === 0) continue;

    const totalEventHours = roundOneDecimal(
      group.events.reduce((sum, e) => sum + Math.max(0, e.durationHours), 0)
    );
    const totalEventDays = roundOneDecimal(totalEventHours / 24);
    const blockerId = group.events[0]?.blockerId ?? null;
    const employeeRef = blockerId
      ? toEmployeeRef(validated.memberById.get(blockerId), validated)
      : null;

    const impact = computeFindingImpact(validated, linkedTasks);
    const id = `repeated-blocking-events-${group.projectId}`;
    const title = `${project.name} stalled ${group.events.length} times in 6 weeks at ${group.stage}`;
    const evidence = [
      {
        label: "Recurring block events",
        value: `${group.events.length} events in 42 days`,
      },
      {
        label: "Bottleneck stage",
        value: group.stage,
      },
      {
        label: "Cumulative hold duration",
        value: `${totalEventHours}h (${totalEventDays} days)`,
      },
      {
        label: "Affected project",
        value: project.name,
      },
    ];

    findings.push({
      id,
      title,
      type: "repeated_blocking",
      severity: group.events.length >= 5 ? "critical" : "high",
      affectedEmployee: employeeRef,
      evidence,
      detectionRule: {
        ruleId: "INT-D4",
        ruleName: "Repeated Blocking — Recurring Project Stage Holds",
        category: "repeated_blocking",
        thresholdSummary:
          "≥ 4 timestamped block events on the same project at the same review stage within 42 days",
        formula:
          "Count(block events for project & stage within 42-day window) ≥ 4",
        calculation: `${group.events.length} events on "${project.name}" at "${group.stage}" totaling ${totalEventHours}h (${totalEventDays} days)`,
        severityRationale: `Critical: ${project.name} repeatedly stalled ${group.events.length} times at the same stage (${totalEventDays} cumulative days).`,
      },
      affectedProjects: toProjectRefs(linkedTasks, validated),
      affectedTasks: toTaskRefs(linkedTasks),
      impact: {
        ...impact,
        blockedHours: Math.max(impact.blockedHours, totalEventHours),
      },
      explanation: `"${project.name}" was blocked ${group.events.length} separate times over the last 6 weeks at the "${group.stage}" step (${totalEventHours}h / ${totalEventDays} cumulative days), while other projects move through the same reviewer with normal waits. This points to a project-stage checklist or backup-reviewer gap, not reviewer speed.`,
      recommendedIntervention: buildRecommendationForFinding({
        findingId: id,
        category: "repeated_blocking",
        title,
        affectedEmployee: employeeRef,
        affectedProjectCount: 1,
        affectedTaskCount: linkedTasks.length,
        blockedHours: totalEventHours,
        approvalStageName: group.stage,
        evidenceSummary: evidence.map((e) => `${e.label}: ${e.value}`),
      }),
    });
  }

  return findings;
}

/**
 * Category B2 / Critical-Path Chain:
 * Detects long sequential dependency chains (length >= 5) stalled by an upstream delay.
 */
export function detectCriticalPathChains(
  validated: ValidatedDataset
): IntelligenceFinding[] {
  const findings: IntelligenceFinding[] = [];
  const downstreamByTaskId = buildDownstreamMap(validated.tasks);

  for (const project of validated.projects) {
    const projectTasks = validated.tasks.filter(
      (t) => t.projectId === project.id
    );
    const projectTaskIds = new Set(projectTasks.map((t) => t.id));

    // Find longest directed chain within this project (DAG traversal with visited guard)
    const memo = new Map<string, string[]>();
    const dfs = (taskId: string, stack: Set<string>): string[] => {
      if (memo.has(taskId)) return memo.get(taskId)!;
      stack.add(taskId);
      let bestTail: string[] = [];
      for (const next of downstreamByTaskId.get(taskId) ?? []) {
        if (!projectTaskIds.has(next.id) || stack.has(next.id)) continue;
        const candidate = dfs(next.id, stack);
        if (candidate.length > bestTail.length) {
          bestTail = candidate;
        }
      }
      stack.delete(taskId);
      const result = [taskId, ...bestTail];
      memo.set(taskId, result);
      return result;
    };

    let longestChainIds: string[] = [];
    for (const task of projectTasks) {
      const chain = dfs(task.id, new Set());
      if (chain.length > longestChainIds.length) {
        longestChainIds = chain;
      }
    }

    if (longestChainIds.length < 5) continue;

    const chainTasks = longestChainIds
      .map((id) => validated.taskById.get(id))
      .filter((t): t is NormalizedTask => t !== undefined);
    const stalledInChain = chainTasks.filter(isTaskStalled);
    if (stalledInChain.length === 0) continue;

    const rootTask = chainTasks[0]!;
    const employeeRef = rootTask.approverId
      ? toEmployeeRef(validated.memberById.get(rootTask.approverId), validated)
      : toEmployeeRef(validated.memberById.get(rootTask.assigneeId), validated);

    const impact = computeFindingImpact(validated, chainTasks);
    const id = `critical-path-${project.id}`;
    const title = `${project.name} has a ${chainTasks.length}-task critical-path chain stalled at "${rootTask.title}"`;
    const evidence = [
      {
        label: "Critical-path length",
        value: `${chainTasks.length} sequential tasks`,
      },
      {
        label: "Simultaneously blocked",
        value: `${stalledInChain.length} tasks in chain`,
      },
      {
        label: "Root stall point",
        value: rootTask.title,
      },
      {
        label: "Project deadline",
        value: project.dueDate,
      },
    ];

    findings.push({
      id,
      title,
      type: "dependency_concentration",
      severity: chainTasks.length >= 6 ? "critical" : "high",
      affectedEmployee: employeeRef,
      evidence,
      detectionRule: {
        ruleId: "INT-F1",
        ruleName: "Critical-Path Dependency Chain",
        category: "dependency_concentration",
        thresholdSummary:
          "Sequential dependency chain ≥ 5 tasks within one project with ≥ 1 actively stalled task",
        formula:
          "LongestPath(project task DAG) ≥ 5 AND Count(stalled tasks in chain) ≥ 1",
        calculation: `${chainTasks.length}-task chain in "${project.name}" (${stalledInChain.length} currently blocked behind "${rootTask.title}")`,
        severityRationale: `Critical: a ${chainTasks.length}-task sequential chain is stalled at its entry gate ahead of ${project.dueDate}.`,
      },
      affectedProjects: toProjectRefs(chainTasks, validated),
      affectedTasks: toTaskRefs(chainTasks),
      impact,
      explanation: `"${project.name}" depends on a ${chainTasks.length}-step sequential dependency chain starting at "${rootTask.title}". Because ${stalledInChain.length} downstream tasks wait on the same upstream gate simultaneously, overlapping wait windows must be merged rather than naively summed.`,
      recommendedIntervention: buildRecommendationForFinding({
        findingId: id,
        category: "dependency_concentration",
        title,
        affectedEmployee: employeeRef,
        affectedProjectCount: 1,
        affectedTaskCount: chainTasks.length,
        blockedHours: impact.blockedHours,
        evidenceSummary: evidence.map((e) => `${e.label}: ${e.value}`),
      }),
    });
  }

  return findings;
}

/**
 * Category E: Single Points of Failure (SPOF)
 * Identifies critical employees with no valid backup who own key approvals or
 * cross-project dependencies.
 */
export function detectSinglePointsOfFailure(
  validated: ValidatedDataset,
  config: IntelligenceConfig
): IntelligenceFinding[] {
  const downstreamByTaskId = buildDownstreamMap(validated.tasks);
  const findings: IntelligenceFinding[] = [];

  for (const member of validated.members) {
    const validBackups = (member.backupMemberIds ?? []).filter(
      (id) => id !== member.id && validated.memberById.has(id)
    );
    if (validBackups.length > 0) continue;

    // Collect active approval tasks owned by this member
    const activeApprovals = validated.tasks.filter(
      (task) =>
        task.status !== "completed" &&
        task.requiresApproval &&
        task.approverId === member.id
    );

    // Collect active downstream tasks depending on this member's tasks
    const ownedTasks = validated.tasks.filter(
      (task) => task.assigneeId === member.id && task.status !== "completed"
    );
    const downstreamDependents = deduplicateTasks(
      ownedTasks.flatMap((task) =>
        (downstreamByTaskId.get(task.id) ?? []).filter(
          (dep) => dep.status !== "completed"
        )
      )
    );

    const impactedTasks = deduplicateTasks([
      ...activeApprovals,
      ...downstreamDependents,
    ]);
    const affectedProjects = toProjectRefs(impactedTasks, validated);
    const criticalOrHighCount = impactedTasks.filter(
      (task) => task.priority === "critical" || task.priority === "high"
    ).length;

    if (
      impactedTasks.length < config.singlePointOfFailure.minImpactedTasks ||
      affectedProjects.length <
        config.singlePointOfFailure.minAffectedProjects ||
      criticalOrHighCount === 0
    ) {
      continue;
    }

    const employeeRef = toEmployeeRef(member, validated);
    const impact = computeFindingImpact(validated, impactedTasks);
    const severityEval = classifySeverity({
      criticalTasksCount: criticalOrHighCount,
      affectedProjectsCount: affectedProjects.length,
      blockedHours: impact.blockedHours,
      hasNoBackup: true,
    });

    const id = `spof-${member.id}`;
    const title = `No backup coverage for ${member.role} (${affectedProjects.length} projects exposed)`;
    const evidence = [
      {
        label: "Backup coverage",
        value: "0 assigned backups",
      },
      {
        label: "Active approvals controlled",
        value: `${activeApprovals.length} tasks`,
      },
      {
        label: "Downstream dependencies",
        value: `${downstreamDependents.length} active tasks`,
      },
      {
        label: "Projects exposed",
        value: `${affectedProjects.length} projects (${criticalOrHighCount} high/critical)`,
      },
    ];

    findings.push({
      id,
      title,
      type: "single_point_of_failure",
      severity: severityEval.severity,
      affectedEmployee: employeeRef,
      evidence,
      detectionRule: {
        ruleId: "INT-E1",
        ruleName: "Single Point of Failure",
        category: "single_point_of_failure",
        thresholdSummary: `0 backup members AND ≥ ${config.singlePointOfFailure.minImpactedTasks} critical/active impacted tasks across ≥ ${config.singlePointOfFailure.minAffectedProjects} projects`,
        formula:
          "backupCount(role) = 0 AND impactedTasks ≥ 3 AND affectedProjects ≥ 2 AND criticalOrHighTasks ≥ 1",
        calculation: `0 backups for ${member.role}; ${activeApprovals.length} active approvals + ${downstreamDependents.length} downstream dependents = ${impactedTasks.length} tasks across ${affectedProjects.length} projects`,
        severityRationale: severityEval.rationale,
      },
      affectedProjects,
      affectedTasks: toTaskRefs(impactedTasks),
      impact,
      explanation: `The organization over-relies on the ${member.role} role (${member.name}), which currently has no designated backup while owning critical approvals or upstream dependencies for ${impactedTasks.length} active tasks across ${affectedProjects.length} projects. Any absence or peak workload immediately exposes multi-project delivery.`,
      recommendedIntervention: buildRecommendationForFinding({
        findingId: id,
        category: "single_point_of_failure",
        title,
        affectedEmployee: employeeRef,
        affectedProjectCount: affectedProjects.length,
        affectedTaskCount: impactedTasks.length,
        blockedHours: impact.blockedHours,
        evidenceSummary: evidence.map((e) => `${e.label}: ${e.value}`),
      }),
    });
  }

  return findings;
}

export function runAllDetectors(
  validated: ValidatedDataset,
  config: IntelligenceConfig
): IntelligenceFinding[] {
  const allFindings = [
    ...detectApprovalConcentration(validated, config),
    ...detectDependencyConcentration(validated, config),
    ...detectCriticalPathChains(validated),
    ...detectLongWaitingTimes(validated, config),
    ...detectRepeatedBlocking(validated, config),
    ...detectSinglePointsOfFailure(validated, config),
  ];

  return allFindings.sort((a, b) => {
    const severityDiff = SEVERITY_ORDER[a.severity] - SEVERITY_ORDER[b.severity];
    if (severityDiff !== 0) return severityDiff;
    const hoursDiff = b.impact.blockedHours - a.impact.blockedHours;
    if (hoursDiff !== 0) return hoursDiff;
    return a.id.localeCompare(b.id);
  });
}
