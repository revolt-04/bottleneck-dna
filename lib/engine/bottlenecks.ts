import type {
  AgencyDataset,
  DetectedBottleneck,
  Task,
  TeamMember,
} from "@/lib/domain/types";

export const RULE_THRESHOLDS = {
  founderApprovalSharePct: 50,
  founderRoutineMinimumCount: 3,
  dependencyHubMinDownstreamTasks: 4,
  dependencyHubMinProjects: 2,
  downstreamQueueMinBlockedTasks: 3,
  downstreamQueueMinProjects: 2,
} as const;

function roundOneDecimal(value: number): number {
  return Math.round(value * 10) / 10;
}

function uniqueStrings(values: readonly string[]): string[] {
  return Array.from(new Set(values));
}

function isStalled(task: Task): boolean {
  return task.status === "blocked" || task.status === "waiting_approval";
}

function getMemberMap(members: readonly TeamMember[]): Map<string, TeamMember> {
  return new Map(members.map((member) => [member.id, member]));
}

function getTaskMap(tasks: readonly Task[]): Map<string, Task> {
  return new Map(tasks.map((task) => [task.id, task]));
}

/**
 * Deterministic rule engine for identifying structural workflow bottlenecks.
 * Every rule uses explicit thresholds and direct dataset counts—zero guessing,
 * zero individual blame or employee scoring.
 */
export function detectStructuralBottlenecks(
  dataset: AgencyDataset
): DetectedBottleneck[] {
  const memberMap = getMemberMap(dataset.members);
  const taskMap = getTaskMap(dataset.tasks);
  const detected: DetectedBottleneck[] = [];

  // Rule R-01: Founder Approval Concentration
  const founderMembers = dataset.members.filter(
    (member) => member.approvalAuthority === "founder"
  );
  const founderIds = new Set(founderMembers.map((member) => member.id));
  const approvalGatedTasks = dataset.tasks.filter(
    (task) => task.requiresApproval && task.approverId !== null
  );
  const founderApprovalTasks = approvalGatedTasks.filter(
    (task) => task.approverId !== null && founderIds.has(task.approverId)
  );
  const founderRoutineTasks = founderApprovalTasks.filter(
    (task) => task.approvalTier === "routine"
  );
  const nonFounderApprovalTasks = approvalGatedTasks.filter(
    (task) => task.approverId !== null && !founderIds.has(task.approverId)
  );

  if (approvalGatedTasks.length > 0) {
    const founderSharePct = roundOneDecimal(
      (founderApprovalTasks.length / approvalGatedTasks.length) * 100
    );

    if (
      founderSharePct >= RULE_THRESHOLDS.founderApprovalSharePct &&
      founderRoutineTasks.length >= RULE_THRESHOLDS.founderRoutineMinimumCount
    ) {
      const founderAvgWait = roundOneDecimal(
        founderApprovalTasks.reduce((sum, task) => sum + task.approvalWaitHours, 0) /
          founderApprovalTasks.length
      );
      const pmAvgWait =
        nonFounderApprovalTasks.length > 0
          ? roundOneDecimal(
              nonFounderApprovalTasks.reduce(
                (sum, task) => sum + task.approvalWaitHours,
                0
              ) / nonFounderApprovalTasks.length
            )
          : 0;
      const impactedHours = founderApprovalTasks.reduce(
        (sum, task) => sum + task.blockedHours,
        0
      );
      const affectedProjectIds = uniqueStrings(
        founderApprovalTasks.map((task) => task.projectId)
      );
      const founderLabel = founderMembers[0]?.role ?? "Founder";

      detected.push({
        id: "bn-founder-approval-queue",
        ruleId: "R-01",
        ruleName: "Founder Approval Concentration",
        type: "approval_concentration",
        title: `${founderSharePct}% of all approvals route through ${founderLabel}`,
        severity: founderSharePct >= 70 ? "critical" : "watch",
        structuralExplanation: `${founderApprovalTasks.length} of ${approvalGatedTasks.length} approval-gated tasks across ${affectedProjectIds.length} projects wait on a single leadership approval tier. ${founderRoutineTasks.length} of those ${founderApprovalTasks.length} tasks are routine deliverables (copy variants, resizes, checklists) rather than strategic sign-offs.`,
        blamelessContext:
          "This is an approval-routing design issue, not a leadership speed issue. Routing routine QA and copy checks to a single executive calendar guarantees queue buildup whenever multiple client sprints overlap.",
        formula:
          "Founder Approval Share = (Founder Approval Tasks ÷ Total Approval-Gated Tasks) × 100",
        calculationBreakdown: `(${founderApprovalTasks.length} ÷ ${approvalGatedTasks.length}) × 100 = ${founderSharePct}% (${founderRoutineTasks.length} routine tier; avg wait ${founderAvgWait}h vs ${pmAvgWait}h for PM approvals)`,
        impactedTaskCount: founderApprovalTasks.length,
        impactedHours,
        affectedProjectIds,
        affectedTaskIds: founderApprovalTasks.map((task) => task.id),
        evidence: [
          {
            label: "Approval share",
            value: `${founderApprovalTasks.length} of ${approvalGatedTasks.length} (${founderSharePct}%)`,
          },
          {
            label: "Routine tasks in queue",
            value: `${founderRoutineTasks.length} routine deliverables`,
          },
          {
            label: "Avg. wait (Founder vs PM)",
            value: `${founderAvgWait}h vs ${pmAvgWait}h`,
          },
          {
            label: "Projects affected",
            value: `${affectedProjectIds.length} of ${dataset.projects.length}`,
          },
        ],
      });
    }
  }

  // Rule R-02: Single-Role Upstream Dependency Hub
  const downstreamByUpstreamOwner = new Map<string, Task[]>();
  let totalDependencyEdges = 0;

  for (const task of dataset.tasks) {
    for (const upstreamId of task.dependsOnTaskIds) {
      const upstreamTask = taskMap.get(upstreamId);
      if (!upstreamTask) continue;
      totalDependencyEdges += 1;
      const list = downstreamByUpstreamOwner.get(upstreamTask.assigneeId) ?? [];
      list.push(task);
      downstreamByUpstreamOwner.set(upstreamTask.assigneeId, list);
    }
  }

  for (const [ownerId, dependentTasksRaw] of downstreamByUpstreamOwner.entries()) {
    const uniqueDownstreamTasks = Array.from(
      new Map(dependentTasksRaw.map((task) => [task.id, task])).values()
    );
    const affectedProjectIds = uniqueStrings(
      uniqueDownstreamTasks.map((task) => task.projectId)
    );

    if (
      uniqueDownstreamTasks.length >=
        RULE_THRESHOLDS.dependencyHubMinDownstreamTasks &&
      affectedProjectIds.length >= RULE_THRESHOLDS.dependencyHubMinProjects
    ) {
      const member = memberMap.get(ownerId);
      const roleLabel = member ? `${member.role} (${member.department})` : ownerId;
      const edgeCount = dependentTasksRaw.length;
      const edgeSharePct =
        totalDependencyEdges > 0
          ? roundOneDecimal((edgeCount / totalDependencyEdges) * 100)
          : 0;
      const stalledDownstream = uniqueDownstreamTasks.filter(isStalled);
      const impactedHours = stalledDownstream.reduce(
        (sum, task) => sum + task.blockedHours,
        0
      );

      detected.push({
        id: `bn-dependency-hub-${ownerId}`,
        ruleId: "R-02",
        ruleName: "Single-Role Dependency Hub",
        type: "dependency_hub",
        title: `${uniqueDownstreamTasks.length} downstream tasks depend on one role: ${member?.role ?? ownerId}`,
        severity: stalledDownstream.length >= 5 ? "critical" : "watch",
        structuralExplanation: `Across ${affectedProjectIds.length} concurrent projects, ${uniqueDownstreamTasks.length} downstream tasks cannot start or finish until upstream deliverables from ${roleLabel} clear review. ${stalledDownstream.length} of those downstream tasks are currently stalled.`,
        blamelessContext:
          "High dependency concentration signals a missing secondary reviewer or overly coupled handoff sequence—not slow individual output. When one specialist role is required before design, motion, and dev can proceed, any upstream pause cascades agency-wide.",
        formula:
          "Dependency Concentration = (Edges Pointing to Role ÷ Total Dependency Edges) × 100",
        calculationBreakdown: `(${edgeCount} edges ÷ ${totalDependencyEdges} total edges) × 100 = ${edgeSharePct}% (${uniqueDownstreamTasks.length} unique downstream tasks across ${affectedProjectIds.length} projects)`,
        impactedTaskCount: uniqueDownstreamTasks.length,
        impactedHours,
        affectedProjectIds,
        affectedTaskIds: uniqueDownstreamTasks.map((task) => task.id),
        evidence: [
          {
            label: "Downstream tasks",
            value: `${uniqueDownstreamTasks.length} tasks (${stalledDownstream.length} stalled)`,
          },
          {
            label: "Dependency edge share",
            value: `${edgeCount} of ${totalDependencyEdges} (${edgeSharePct}%)`,
          },
          {
            label: "Cascade blocked hours",
            value: `${impactedHours} hrs`,
          },
          {
            label: "Projects affected",
            value: `${affectedProjectIds.length} of ${dataset.projects.length}`,
          },
        ],
      });
    }
  }

  // Rule R-03: Cross-Project Downstream Stall Queue
  const blockedWithDependenciesByOwner = new Map<string, Task[]>();
  for (const task of dataset.tasks) {
    if (task.status === "blocked" && task.dependsOnTaskIds.length > 0) {
      const list = blockedWithDependenciesByOwner.get(task.assigneeId) ?? [];
      list.push(task);
      blockedWithDependenciesByOwner.set(task.assigneeId, list);
    }
  }

  for (const [assigneeId, blockedTasks] of blockedWithDependenciesByOwner.entries()) {
    const affectedProjectIds = uniqueStrings(
      blockedTasks.map((task) => task.projectId)
    );

    if (
      blockedTasks.length >= RULE_THRESHOLDS.downstreamQueueMinBlockedTasks &&
      affectedProjectIds.length >= RULE_THRESHOLDS.downstreamQueueMinProjects
    ) {
      const member = memberMap.get(assigneeId);
      const impactedHours = blockedTasks.reduce(
        (sum, task) => sum + task.blockedHours,
        0
      );

      detected.push({
        id: `bn-handoff-queue-${assigneeId}`,
        ruleId: "R-03",
        ruleName: "Cross-Project Handoff Stall",
        type: "cross_project_handoff",
        title: `${blockedTasks.length} ${member?.department ?? "downstream"} tasks stalled across ${affectedProjectIds.length} launches`,
        severity: "watch",
        structuralExplanation: `${member?.role ?? assigneeId} has ${blockedTasks.length} launch-critical tasks blocked simultaneously across ${affectedProjectIds.length} projects because upstream design tokens and copy approvals have not been unlocked.`,
        blamelessContext:
          "Downstream engineering and launch teams are absorbing idle wait time created earlier in the workflow. Decoupling component scaffolding from final copy/brand sign-off removes this cross-project pileup.",
        formula:
          "Cross-Project Handoff Stall = Count(blocked tasks with upstream dependencies per role across ≥ 2 projects)",
        calculationBreakdown: `${blockedTasks.length} blocked tasks × upstream dependencies across ${affectedProjectIds.length} projects = ${impactedHours} blocked hrs`,
        impactedTaskCount: blockedTasks.length,
        impactedHours,
        affectedProjectIds,
        affectedTaskIds: blockedTasks.map((task) => task.id),
        evidence: [
          {
            label: "Stalled tasks",
            value: `${blockedTasks.length} launch tasks`,
          },
          {
            label: "Blocked hours",
            value: `${impactedHours} hrs`,
          },
          {
            label: "Projects delayed",
            value: `${affectedProjectIds.length} concurrent launches`,
          },
          {
            label: "Affected function",
            value: member?.department ?? "Delivery",
          },
        ],
      });
    }
  }

  return detected.sort((a, b) => b.impactedHours - a.impactedHours);
}
