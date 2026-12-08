import type {
  AgencyDataset,
  MetricCardData,
  OverviewSnapshot,
  ProjectImpactRow,
  Task,
} from "@/lib/domain/types";
import { detectStructuralBottlenecks } from "./bottlenecks.ts";

function roundOneDecimal(value: number): number {
  return Math.round(value * 10) / 10;
}

function isStalled(task: Task): boolean {
  return task.status === "blocked" || task.status === "waiting_approval";
}

function computeProjectImpacts(dataset: AgencyDataset): ProjectImpactRow[] {
  const memberMap = new Map(dataset.members.map((member) => [member.id, member]));

  return dataset.projects
    .map((project) => {
      const projectTasks = dataset.tasks.filter(
        (task) => task.projectId === project.id
      );
      const blockedTasks = projectTasks.filter((task) => task.status === "blocked");
      const waitingApprovalTasks = projectTasks.filter(
        (task) => task.status === "waiting_approval"
      );
      const stalledTasks = [...blockedTasks, ...waitingApprovalTasks];
      const blockedHours = stalledTasks.reduce(
        (sum, task) => sum + task.blockedHours,
        0
      );
      const approvalTasks = projectTasks.filter((task) => task.requiresApproval);
      const avgApprovalWaitHours =
        approvalTasks.length > 0
          ? roundOneDecimal(
              approvalTasks.reduce((sum, task) => sum + task.approvalWaitHours, 0) /
                approvalTasks.length
            )
          : null;

      let primaryConstraint = "No active structural blockers";
      if (waitingApprovalTasks.length > 0 && blockedTasks.length > 0) {
        const approverIds = new Set(
          waitingApprovalTasks
            .map((task) => task.approverId)
            .filter((id): id is string => id !== null)
        );
        const firstApprover = Array.from(approverIds)
          .map((id) => memberMap.get(id)?.role)
          .filter(Boolean)[0];
        primaryConstraint = `${firstApprover ?? "Approval"} queue + upstream dependency chain`;
      } else if (waitingApprovalTasks.length > 0) {
        const approver = waitingApprovalTasks[0]?.approverId
          ? memberMap.get(waitingApprovalTasks[0].approverId)
          : undefined;
        primaryConstraint = `Waiting on ${approver?.role ?? "approver"} review`;
      } else if (blockedTasks.length > 0) {
        primaryConstraint = "Blocked on upstream task dependencies";
      }

      return {
        projectId: project.id,
        projectName: project.name,
        client: project.client,
        status: project.status,
        dueDate: project.dueDate,
        totalTasks: projectTasks.length,
        blockedTasks: blockedTasks.length,
        waitingApprovalTasks: waitingApprovalTasks.length,
        blockedHours,
        avgApprovalWaitHours,
        primaryConstraint,
      };
    })
    .sort((a, b) => b.blockedHours - a.blockedHours);
}

/**
 * Computes every Overview KPI and structural bottleneck directly from the dataset.
 * Zero hardcoded statistics: every card includes its exact formula and live math.
 */
export function computeAgencyOverview(dataset: AgencyDataset): OverviewSnapshot {
  const memberMap = new Map(dataset.members.map((member) => [member.id, member]));
  const taskMap = new Map(dataset.tasks.map((task) => [task.id, task]));

  const activeTasks = dataset.tasks.filter((task) => task.status !== "completed");
  const dependencyBlockedTasks = dataset.tasks.filter(
    (task) => task.status === "blocked"
  );
  const waitingApprovalTasks = dataset.tasks.filter(
    (task) => task.status === "waiting_approval"
  );
  const stalledTasks = dataset.tasks.filter(isStalled);

  // 1. Blocked Tasks
  const stalledSharePct =
    activeTasks.length > 0
      ? roundOneDecimal((stalledTasks.length / activeTasks.length) * 100)
      : 0;

  // 2. Total Blocked Hours
  const totalBlockedHours = stalledTasks.reduce(
    (sum, task) => sum + task.blockedHours,
    0
  );
  const avgBlockedHoursPerStalled =
    stalledTasks.length > 0
      ? roundOneDecimal(totalBlockedHours / stalledTasks.length)
      : 0;

  // 3. Affected Projects
  const affectedProjectIds = Array.from(
    new Set(stalledTasks.map((task) => task.projectId))
  );
  const affectedProjectsPct =
    dataset.projects.length > 0
      ? roundOneDecimal((affectedProjectIds.length / dataset.projects.length) * 100)
      : 0;

  // 4. Average Approval Wait Time
  const approvalGatedTasks = dataset.tasks.filter(
    (task) => task.requiresApproval && task.approverId !== null
  );
  const totalApprovalWaitHours = approvalGatedTasks.reduce(
    (sum, task) => sum + task.approvalWaitHours,
    0
  );
  const avgApprovalWaitHours =
    approvalGatedTasks.length > 0
      ? roundOneDecimal(totalApprovalWaitHours / approvalGatedTasks.length)
      : 0;

  // 5. Founder Approval Share
  const founderIds = new Set(
    dataset.members
      .filter((member) => member.approvalAuthority === "founder")
      .map((member) => member.id)
  );
  const founderApprovalTasks = approvalGatedTasks.filter(
    (task) => task.approverId !== null && founderIds.has(task.approverId)
  );
  const founderRoutineApprovals = founderApprovalTasks.filter(
    (task) => task.approvalTier === "routine"
  );
  const founderApprovalSharePct =
    approvalGatedTasks.length > 0
      ? roundOneDecimal(
          (founderApprovalTasks.length / approvalGatedTasks.length) * 100
        )
      : 0;

  // 6. Top Dependency Concentration
  const edgesByUpstreamOwner = new Map<string, Task[]>();
  let totalDependencyEdges = 0;

  for (const task of dataset.tasks) {
    for (const upstreamId of task.dependsOnTaskIds) {
      const upstreamTask = taskMap.get(upstreamId);
      if (!upstreamTask) continue;
      totalDependencyEdges += 1;
      const list = edgesByUpstreamOwner.get(upstreamTask.assigneeId) ?? [];
      list.push(task);
      edgesByUpstreamOwner.set(upstreamTask.assigneeId, list);
    }
  }

  let topOwnerId: string | null = null;
  let topOwnerEdgeCount = 0;
  let topOwnerDependentTasks: Task[] = [];

  for (const [ownerId, dependentTasks] of edgesByUpstreamOwner.entries()) {
    if (dependentTasks.length > topOwnerEdgeCount) {
      topOwnerId = ownerId;
      topOwnerEdgeCount = dependentTasks.length;
      topOwnerDependentTasks = dependentTasks;
    }
  }

  const topDependencySharePct =
    totalDependencyEdges > 0
      ? roundOneDecimal((topOwnerEdgeCount / totalDependencyEdges) * 100)
      : 0;
  const topOwnerRole =
    (topOwnerId ? memberMap.get(topOwnerId)?.role : null) ?? "No upstream hub";

  const metrics: MetricCardData[] = [
    {
      id: "blocked-tasks",
      label: "Blocked Tasks",
      formattedValue: `${stalledTasks.length}`,
      numericValue: stalledTasks.length,
      unit: "tasks",
      subtext: `${stalledSharePct}% of ${activeTasks.length} active tasks (${dependencyBlockedTasks.length} dependency · ${waitingApprovalTasks.length} approval)`,
      formula: "Count(tasks where status ∈ {blocked, waiting_approval})",
      calculationBreakdown: `${dependencyBlockedTasks.length} blocked + ${waitingApprovalTasks.length} waiting approval = ${stalledTasks.length} stalled (${stalledTasks.length} ÷ ${activeTasks.length} active = ${stalledSharePct}%)`,
      sourceScope: `${dataset.tasks.length} total tasks in ${dataset.reportingWindowLabel}`,
      severity:
        stalledSharePct >= 50
          ? "critical"
          : stalledSharePct >= 25
            ? "watch"
            : "healthy",
      supportingTaskIds: stalledTasks.map((task) => task.id),
    },
    {
      id: "blocked-hours",
      label: "Total Blocked Hours",
      formattedValue: `${totalBlockedHours}h`,
      numericValue: totalBlockedHours,
      unit: "hours",
      subtext: `Avg. ${avgBlockedHoursPerStalled}h lost per stalled task across active sprints`,
      formula: "Σ(task.blockedHours for tasks where status ∈ {blocked, waiting_approval})",
      calculationBreakdown: `Sum across ${stalledTasks.length} stalled tasks = ${totalBlockedHours}h (${totalBlockedHours}h ÷ ${stalledTasks.length || 1} = ${avgBlockedHoursPerStalled}h avg)`,
      sourceScope: "Logged wait & stall hours on active tasks",
      severity:
        totalBlockedHours >= 150
          ? "critical"
          : totalBlockedHours >= 60
            ? "watch"
            : "healthy",
      supportingTaskIds: stalledTasks.map((task) => task.id),
    },
    {
      id: "affected-projects",
      label: "Affected Projects",
      formattedValue: `${affectedProjectIds.length} / ${dataset.projects.length}`,
      numericValue: affectedProjectIds.length,
      unit: "projects",
      subtext: `${affectedProjectsPct}% of active client projects have at least one stalled task`,
      formula: "Count(distinct projectId of stalled tasks) ÷ Count(active projects)",
      calculationBreakdown: `${affectedProjectIds.length} affected ÷ ${dataset.projects.length} projects × 100 = ${affectedProjectsPct}%`,
      sourceScope: `${dataset.projects.length} active client engagements`,
      severity:
        affectedProjectsPct >= 70
          ? "critical"
          : affectedProjectsPct >= 40
            ? "watch"
            : "healthy",
      supportingTaskIds: stalledTasks.map((task) => task.id),
    },
    {
      id: "avg-approval-wait",
      label: "Avg. Approval Wait Time",
      formattedValue: `${avgApprovalWaitHours}h`,
      numericValue: avgApprovalWaitHours,
      unit: "hours",
      subtext: `Measured across ${approvalGatedTasks.length} approval-gated deliverables`,
      formula: "Σ(task.approvalWaitHours) ÷ Count(approval-gated tasks)",
      calculationBreakdown: `${totalApprovalWaitHours}h total wait ÷ ${approvalGatedTasks.length} approval-gated tasks = ${avgApprovalWaitHours}h`,
      sourceScope: "All tasks with requiresApproval = true",
      severity:
        avgApprovalWaitHours >= 18
          ? "critical"
          : avgApprovalWaitHours >= 10
            ? "watch"
            : "healthy",
      supportingTaskIds: approvalGatedTasks.map((task) => task.id),
    },
    {
      id: "founder-approval-share",
      label: "Founder Approval Share",
      formattedValue: `${founderApprovalSharePct}%`,
      numericValue: founderApprovalSharePct,
      unit: "percent",
      subtext: `${founderApprovalTasks.length} of ${approvalGatedTasks.length} approvals (${founderRoutineApprovals.length} routine tier)`,
      formula: "(Count(founder-assigned approvals) ÷ Count(all approvals)) × 100",
      calculationBreakdown: `(${founderApprovalTasks.length} ÷ ${approvalGatedTasks.length}) × 100 = ${founderApprovalSharePct}% (${founderRoutineApprovals.length} routine tasks eligible for PM review)`,
      sourceScope: "Approval routing by authority tier",
      severity:
        founderApprovalSharePct >= 65
          ? "critical"
          : founderApprovalSharePct >= 40
            ? "watch"
            : "healthy",
      supportingTaskIds: founderApprovalTasks.map((task) => task.id),
    },
    {
      id: "dependency-concentration",
      label: "Top Dependency Concentration",
      formattedValue: `${topDependencySharePct}%`,
      numericValue: topDependencySharePct,
      unit: "percent",
      subtext: `${topOwnerEdgeCount} of ${totalDependencyEdges} dependency links funnel through ${topOwnerRole}`,
      formula: "(Max(downstream edges per single role) ÷ Total dependency edges) × 100",
      calculationBreakdown: `(${topOwnerEdgeCount} ÷ ${totalDependencyEdges}) × 100 = ${topDependencySharePct}% concentrated on ${topOwnerRole}`,
      sourceScope: "Directed task dependency graph",
      severity:
        topDependencySharePct >= 45
          ? "critical"
          : topDependencySharePct >= 30
            ? "watch"
            : "healthy",
      supportingTaskIds: Array.from(
        new Set(topOwnerDependentTasks.map((task) => task.id))
      ),
    },
  ];

  const bottlenecks = detectStructuralBottlenecks(dataset);
  const projectImpacts = computeProjectImpacts(dataset);

  return {
    dataset,
    metrics,
    bottlenecks,
    projectImpacts,
    summary: {
      totalProjects: dataset.projects.length,
      affectedProjects: affectedProjectIds.length,
      totalTasks: dataset.tasks.length,
      activeTasks: activeTasks.length,
      blockedOrWaitingTasks: stalledTasks.length,
      totalBlockedHours,
      totalApprovalGatedTasks: approvalGatedTasks.length,
      founderRoutineApprovals: founderRoutineApprovals.length,
    },
  };
}
