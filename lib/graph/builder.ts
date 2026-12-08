import type { AgencyDataset } from "../domain/types.ts";
import { isTaskStalled } from "../intelligence/impact.ts";
import {
  roundOneDecimal,
  SEVERITY_ORDER,
  validateAndNormalizeDataset,
} from "../intelligence/rules.ts";
import type {
  FindingSeverity,
  IntelligenceFinding,
  IntelligenceReport,
  NormalizedTask,
} from "../intelligence/types.ts";
import type {
  DependencyGraphData,
  DependencyGraphEdge,
  DependencyGraphNode,
  GraphEdgeKind,
  GraphFilterState,
  GraphHighlightState,
  NodeSeverityState,
} from "./types.ts";

const COLUMN_X = {
  employee: 0,
  approval: 350,
  task: 710,
  project: 1120,
} as const;

const ROW_SPACING = {
  employee: 138,
  approval: 148,
  task: 122,
  projectGroupGap: 56,
} as const;

const FOCUS_AUTO_THRESHOLD = 45;

function slugify(value: string): string {
  return value
    .toLowerCase()
    .replace(/[^a-z0-9]+/g, "-")
    .replace(/^-|-$/g, "");
}

function maxSeverity(
  current: NodeSeverityState,
  candidate: FindingSeverity
): NodeSeverityState {
  if (current === "none") return candidate;
  return SEVERITY_ORDER[candidate] < SEVERITY_ORDER[current]
    ? candidate
    : current;
}

export function getApprovalNodeId(approverId: string, stageName: string): string {
  return `apr:${approverId}:${slugify(stageName)}`;
}

export function getEmployeeNodeId(memberId: string): string {
  return `emp:${memberId}`;
}

export function getTaskNodeId(taskId: string): string {
  return `tsk:${taskId}`;
}

export function getProjectNodeId(projectId: string): string {
  return `prj:${projectId}`;
}

/**
 * Builds a deterministic, strictly validated dependency graph directly from the
 * application dataset and Phase 2 IntelligenceReport.
 * - Every node maps to an actual entity (no decorative nodes).
 * - Every edge references existing source and target nodes.
 * - Uses a 4-column layered layout (Employee -> Approval -> Task -> Project)
 *   grouped by project to prevent overlaps.
 */
export function buildDependencyGraph(
  dataset: AgencyDataset,
  report: IntelligenceReport,
  filters: GraphFilterState
): DependencyGraphData {
  const validated = validateAndNormalizeDataset(dataset);
  const edgeTypeSet = new Set<GraphEdgeKind>(filters.edgeTypes);

  // Map Phase 2 findings onto entity IDs for severity & bottleneck highlighting
  const findingsByMemberId = new Map<string, IntelligenceFinding[]>();
  const findingsByTaskId = new Map<string, IntelligenceFinding[]>();
  const findingsByProjectId = new Map<string, IntelligenceFinding[]>();

  for (const finding of report.findings) {
    if (finding.affectedEmployee) {
      const list = findingsByMemberId.get(finding.affectedEmployee.id) ?? [];
      list.push(finding);
      findingsByMemberId.set(finding.affectedEmployee.id, list);
    }
    for (const taskRef of finding.affectedTasks) {
      const list = findingsByTaskId.get(taskRef.id) ?? [];
      list.push(finding);
      findingsByTaskId.set(taskRef.id, list);
    }
    for (const projectRef of finding.affectedProjects) {
      const list = findingsByProjectId.get(projectRef.id) ?? [];
      list.push(finding);
      findingsByProjectId.set(projectRef.id, list);
    }
  }

  const getHighestSeverity = (
    findings: readonly IntelligenceFinding[] | undefined
  ): NodeSeverityState => {
    if (!findings || findings.length === 0) return "none";
    let best: NodeSeverityState = "none";
    for (const f of findings) {
      best = maxSeverity(best, f.severity);
    }
    return best;
  };

  // Build downstream task index across the full dataset for accurate inspector counts
  const downstreamByTaskId = new Map<string, string[]>();
  for (const task of validated.tasks) {
    for (const depId of task.dependsOnTaskIds) {
      const list = downstreamByTaskId.get(depId) ?? [];
      list.push(task.id);
      downstreamByTaskId.set(depId, list);
    }
  }

  // Filter tasks based on user filters
  const autoFocused =
    filters.focusedMode || validated.tasks.length > FOCUS_AUTO_THRESHOLD;

  const selectedFinding = filters.selectedFindingId
    ? report.findings.find((f) => f.id === filters.selectedFindingId) ?? null
    : null;
  const selectedFindingTaskIds = new Set(
    selectedFinding?.affectedTasks.map((t) => t.id) ?? []
  );

  let visibleTasks: NormalizedTask[] = validated.tasks.filter((task) => {
    if (!validated.projectById.has(task.projectId)) return false;
    if (!validated.memberById.has(task.assigneeId)) return false;

    if (filters.projectId !== "all" && task.projectId !== filters.projectId) {
      return false;
    }

    if (filters.employeeId !== "all") {
      const matchesAssignee = task.assigneeId === filters.employeeId;
      const matchesApprover = task.approverId === filters.employeeId;
      const matchesUpstreamOwner = task.dependsOnTaskIds.some(
        (depId) => validated.taskById.get(depId)?.assigneeId === filters.employeeId
      );
      if (!matchesAssignee && !matchesApprover && !matchesUpstreamOwner) {
        return false;
      }
    }

    if (filters.blockedOnly && !isTaskStalled(task)) {
      return false;
    }

    if (filters.severity !== "all") {
      const taskFindings = findingsByTaskId.get(task.id) ?? [];
      const matchesSeverity = taskFindings.some(
        (f) => f.severity === filters.severity
      );
      if (!matchesSeverity) return false;
    }

    if (autoFocused) {
      const hasFinding = (findingsByTaskId.get(task.id)?.length ?? 0) > 0;
      const isStalled = isTaskStalled(task);
      const isUpstreamOfStalled = (downstreamByTaskId.get(task.id) ?? []).some(
        (downId) => {
          const down = validated.taskById.get(downId);
          return down ? isTaskStalled(down) : false;
        }
      );
      if (
        !hasFinding &&
        !isStalled &&
        !isUpstreamOfStalled &&
        !selectedFindingTaskIds.has(task.id)
      ) {
        return false;
      }
    }

    return true;
  });

  // Sort tasks deterministically by projectId, then task ID
  visibleTasks = [...visibleTasks].sort((a, b) => {
    const projDiff = a.projectId.localeCompare(b.projectId);
    if (projDiff !== 0) return projDiff;
    return a.id.localeCompare(b.id);
  });

  if (visibleTasks.length === 0) {
    return {
      nodes: [],
      edges: [],
      nodeById: new Map(),
      stats: {
        totalNodes: 0,
        totalEdges: 0,
        employeeNodes: 0,
        approvalNodes: 0,
        taskNodes: 0,
        projectNodes: 0,
        bottleneckNodes: 0,
      },
      isFocusedViewActive: autoFocused,
    };
  }

  const visibleTaskIds = new Set(visibleTasks.map((t) => t.id));
  const visibleProjectIds = new Set(visibleTasks.map((t) => t.projectId));
  const visibleMemberIds = new Set<string>();

  // Group approval nodes by (approverId, stageName)
  const approvalGroups = new Map<
    string,
    {
      approverId: string;
      stageName: string;
      tasks: NormalizedTask[];
    }
  >();

  for (const task of visibleTasks) {
    visibleMemberIds.add(task.assigneeId);
    if (
      task.requiresApproval &&
      task.approverId &&
      validated.memberById.has(task.approverId)
    ) {
      visibleMemberIds.add(task.approverId);
      const stageName =
        task.approvalStage?.trim() ||
        (task.approvalTier === "strategic"
          ? "Strategic Review"
          : "Routine Approval");
      const aprId = getApprovalNodeId(task.approverId, stageName);
      const existing = approvalGroups.get(aprId);
      if (existing) {
        existing.tasks.push(task);
      } else {
        approvalGroups.set(aprId, {
          approverId: task.approverId,
          stageName,
          tasks: [task],
        });
      }
    }
  }

  const nodes: DependencyGraphNode[] = [];

  // 1. Layout Task Nodes grouped by Project (Column 2) & track project Y midpoints
  const projectYBounds = new Map<string, { minY: number; maxY: number }>();
  let currentTaskY = 0;
  let lastProjectId: string | null = null;

  for (const task of visibleTasks) {
    if (lastProjectId !== null && lastProjectId !== task.projectId) {
      currentTaskY += ROW_SPACING.projectGroupGap;
    }
    lastProjectId = task.projectId;

    const project = validated.projectById.get(task.projectId)!;
    const assignee = validated.memberById.get(task.assigneeId)!;
    const approver = task.approverId
      ? validated.memberById.get(task.approverId) ?? null
      : null;
    const taskFindings = findingsByTaskId.get(task.id) ?? [];
    const severity = getHighestSeverity(taskFindings);
    const stalled = isTaskStalled(task);

    const bounds = projectYBounds.get(task.projectId);
    if (!bounds) {
      projectYBounds.set(task.projectId, {
        minY: currentTaskY,
        maxY: currentTaskY,
      });
    } else {
      bounds.maxY = currentTaskY;
    }

    nodes.push({
      id: getTaskNodeId(task.id),
      kind: "task",
      label: task.title,
      subtitle: `${assignee.name} · ${task.priority} priority`,
      position: { x: COLUMN_X.task, y: currentTaskY },
      severity,
      isBlocked: stalled,
      isBottleneck: severity === "critical" || severity === "high",
      details: {
        kind: "task",
        taskId: task.id,
        projectId: task.projectId,
        projectName: project.name,
        title: task.title,
        status: task.status,
        priority: task.priority,
        assigneeId: assignee.id,
        assigneeName: assignee.name,
        assigneeRole: assignee.role,
        approverName: approver?.name ?? null,
        dueDate: task.dueDate ?? null,
        blockedHours: task.blockedHours,
        approvalWaitHours: task.approvalWaitHours,
        blockedReason: task.blockedReason,
        upstreamTaskIds: task.dependsOnTaskIds,
        downstreamTaskIds: downstreamByTaskId.get(task.id) ?? [],
        relatedFindingIds: taskFindings.map((f) => f.id),
      },
    });

    currentTaskY += ROW_SPACING.task;
  }

  // 2. Layout Project Nodes aligned to the midpoint of their tasks (Column 3)
  const sortedProjects = Array.from(visibleProjectIds)
    .map((id) => validated.projectById.get(id)!)
    .sort((a, b) => a.id.localeCompare(b.id));

  let minProjectY = -Infinity;
  for (const project of sortedProjects) {
    const bounds = projectYBounds.get(project.id);
    let y = bounds ? Math.round((bounds.minY + bounds.maxY) / 2) : 0;
    if (y < minProjectY) {
      y = minProjectY;
    }
    minProjectY = y + 150;

    const projectTasks = validated.tasks.filter(
      (t) => t.projectId === project.id
    );
    const stalledTasks = projectTasks.filter(isTaskStalled);
    const blockedHours = stalledTasks.reduce(
      (sum, t) => sum + t.blockedHours,
      0
    );
    const dependencyCount = projectTasks.reduce(
      (sum, t) => sum + t.dependsOnTaskIds.length,
      0
    );
    const projectFindings = findingsByProjectId.get(project.id) ?? [];
    const severity = getHighestSeverity(projectFindings);

    nodes.push({
      id: getProjectNodeId(project.id),
      kind: "project",
      label: project.name,
      subtitle: `${project.client} · Due ${project.dueDate}`,
      position: { x: COLUMN_X.project, y },
      severity,
      isBlocked: stalledTasks.length > 0,
      isBottleneck: severity === "critical" || severity === "high",
      details: {
        kind: "project",
        projectId: project.id,
        name: project.name,
        client: project.client,
        status: project.status,
        dueDate: project.dueDate,
        category: project.category,
        totalTaskCount: projectTasks.length,
        stalledTaskCount: stalledTasks.length,
        blockedHours,
        dependencyCount,
        relatedFindingIds: projectFindings.map((f) => f.id),
      },
    });
  }

  // 3. Layout Approval Nodes (Column 1)
  const sortedApprovals = Array.from(approvalGroups.entries()).sort((a, b) =>
    a[0].localeCompare(b[0])
  );

  sortedApprovals.forEach(([aprId, group], index) => {
    const approver = validated.memberById.get(group.approverId)!;
    const waitingTasks = group.tasks.filter(
      (t) => t.status === "waiting_approval"
    );
    const routineCount = group.tasks.filter(
      (t) => t.approvalTier === "routine"
    ).length;
    const strategicCount = group.tasks.filter(
      (t) => t.approvalTier === "strategic"
    ).length;
    const avgWaitHours =
      group.tasks.length > 0
        ? roundOneDecimal(
            group.tasks.reduce((sum, t) => sum + t.approvalWaitHours, 0) /
              group.tasks.length
          )
        : 0;

    const groupFindingIds = new Set<string>();
    let severity: NodeSeverityState = "none";
    for (const t of group.tasks) {
      for (const f of findingsByTaskId.get(t.id) ?? []) {
        groupFindingIds.add(f.id);
        severity = maxSeverity(severity, f.severity);
      }
    }

    nodes.push({
      id: aprId,
      kind: "approval",
      label: group.stageName,
      subtitle: `${approver.name} · ${waitingTasks.length} waiting`,
      position: { x: COLUMN_X.approval, y: index * ROW_SPACING.approval + 20 },
      severity,
      isBlocked: waitingTasks.length > 0,
      isBottleneck:
        waitingTasks.length >= 2 ||
        severity === "critical" ||
        severity === "high",
      details: {
        kind: "approval",
        approverId: approver.id,
        approverName: approver.name,
        approverRole: approver.role,
        stageName: group.stageName,
        totalApprovalTasks: group.tasks.length,
        waitingTaskIds: waitingTasks.map((t) => t.id),
        waitingTaskTitles: waitingTasks.map((t) => t.title),
        routineCount,
        strategicCount,
        avgWaitHours,
        relatedFindingIds: Array.from(groupFindingIds),
      },
    });
  });

  // 4. Layout Employee Nodes (Column 0)
  const sortedMembers = Array.from(visibleMemberIds)
    .map((id) => validated.memberById.get(id)!)
    .sort((a, b) => {
      const sevA = getHighestSeverity(findingsByMemberId.get(a.id));
      const sevB = getHighestSeverity(findingsByMemberId.get(b.id));
      const rankA = sevA === "none" ? 99 : SEVERITY_ORDER[sevA];
      const rankB = sevB === "none" ? 99 : SEVERITY_ORDER[sevB];
      if (rankA !== rankB) return rankA - rankB;
      return a.name.localeCompare(b.name);
    });

  sortedMembers.forEach((member, index) => {
    const assignedTasks = validated.tasks.filter(
      (t) => t.assigneeId === member.id
    );
    const stalledAssigned = assignedTasks.filter(isTaskStalled);
    const pendingApprovals = validated.tasks.filter(
      (t) =>
        t.status === "waiting_approval" &&
        t.requiresApproval &&
        t.approverId === member.id
    );

    const dependentTaskSet = new Set<string>();
    for (const owned of assignedTasks) {
      for (const downId of downstreamByTaskId.get(owned.id) ?? []) {
        dependentTaskSet.add(downId);
      }
    }

    const validBackups = (member.backupMemberIds ?? []).filter(
      (id) => id !== member.id && validated.memberById.has(id)
    );
    const memberFindings = findingsByMemberId.get(member.id) ?? [];
    const severity = getHighestSeverity(memberFindings);

    nodes.push({
      id: getEmployeeNodeId(member.id),
      kind: "employee",
      label: member.name,
      subtitle: member.role,
      position: { x: COLUMN_X.employee, y: index * ROW_SPACING.employee + 10 },
      severity,
      isBlocked: pendingApprovals.length > 0 || stalledAssigned.length > 0,
      isBottleneck: severity === "critical" || severity === "high",
      details: {
        kind: "employee",
        memberId: member.id,
        name: member.name,
        role: member.role,
        department: member.department,
        weeklyCapacityHours: member.weeklyCapacityHours,
        assignedTaskCount: assignedTasks.length,
        stalledAssignedTaskCount: stalledAssigned.length,
        pendingApprovalCount: pendingApprovals.length,
        downstreamDependentCount: dependentTaskSet.size,
        hasBackup: validBackups.length > 0,
        relatedFindingIds: memberFindings.map((f) => f.id),
      },
    });
  });

  const nodeById = new Map(nodes.map((n) => [n.id, n]));

  // 5. Build Strictly Validated Edges (only between existing nodes)
  const edges: DependencyGraphEdge[] = [];
  const edgeIds = new Set<string>();

  const addEdge = (edge: DependencyGraphEdge) => {
    if (!edgeTypeSet.has(edge.kind)) return;
    if (!nodeById.has(edge.source) || !nodeById.has(edge.target)) return;
    if (edgeIds.has(edge.id)) return;
    edgeIds.add(edge.id);
    edges.push(edge);
  };

  // Approval owner -> Approval stage ("requires_approval_from")
  for (const [aprId, group] of approvalGroups.entries()) {
    const empNodeId = getEmployeeNodeId(group.approverId);
    const aprNode = nodeById.get(aprId);
    addEdge({
      id: `edge:apr-owner:${empNodeId}->${aprId}`,
      source: empNodeId,
      target: aprId,
      kind: "requires_approval_from",
      label: "Approves",
      isBottleneckPath: Boolean(aprNode?.isBottleneck),
    });
  }

  for (const task of visibleTasks) {
    const taskNodeId = getTaskNodeId(task.id);
    const empNodeId = getEmployeeNodeId(task.assigneeId);
    const projectNodeId = getProjectNodeId(task.projectId);
    const taskNode = nodeById.get(taskNodeId);

    // Employee -> Task ("assigned_to")
    addEdge({
      id: `edge:assigned:${empNodeId}->${taskNodeId}`,
      source: empNodeId,
      target: taskNodeId,
      kind: "assigned_to",
      label: "Assigned to",
      isBottleneckPath: Boolean(taskNode?.isBottleneck && isTaskStalled(task)),
    });

    // Approval -> Task ("requires_approval_from" or "blocks" if waiting_approval)
    if (
      task.requiresApproval &&
      task.approverId &&
      validated.memberById.has(task.approverId)
    ) {
      const stageName =
        task.approvalStage?.trim() ||
        (task.approvalTier === "strategic"
          ? "Strategic Review"
          : "Routine Approval");
      const aprNodeId = getApprovalNodeId(task.approverId, stageName);

      addEdge({
        id: `edge:req-apr:${aprNodeId}->${taskNodeId}`,
        source: aprNodeId,
        target: taskNodeId,
        kind:
          task.status === "waiting_approval"
            ? "blocks"
            : "requires_approval_from",
        label:
          task.status === "waiting_approval"
            ? `Blocks (${task.approvalWaitHours}h wait)`
            : "Requires approval",
        isBottleneckPath: task.status === "waiting_approval",
      });
    }

    // Task -> Downstream Task ("depends_on" or "blocks")
    for (const depId of task.dependsOnTaskIds) {
      if (!visibleTaskIds.has(depId)) continue;
      const upstreamTask = validated.taskById.get(depId);
      const depNodeId = getTaskNodeId(depId);
      const isActivelyBlocking =
        task.status === "blocked" &&
        upstreamTask !== undefined &&
        upstreamTask.status !== "completed";

      addEdge({
        id: `edge:dep:${depNodeId}->${taskNodeId}`,
        source: depNodeId,
        target: taskNodeId,
        kind: isActivelyBlocking ? "blocks" : "depends_on",
        label: isActivelyBlocking ? "Blocks" : "Depends on",
        isBottleneckPath: isActivelyBlocking,
      });
    }

    // Task -> Project ("blocks" if stalled, "depends_on" otherwise)
    const stalled = isTaskStalled(task);
    addEdge({
      id: `edge:proj:${taskNodeId}->${projectNodeId}`,
      source: taskNodeId,
      target: projectNodeId,
      kind: stalled ? "blocks" : "depends_on",
      label: stalled ? `Delays (${task.blockedHours}h)` : "Feeds project",
      isBottleneckPath: stalled,
    });
  }

  return {
    nodes,
    edges,
    nodeById,
    stats: {
      totalNodes: nodes.length,
      totalEdges: edges.length,
      employeeNodes: nodes.filter((n) => n.kind === "employee").length,
      approvalNodes: nodes.filter((n) => n.kind === "approval").length,
      taskNodes: nodes.filter((n) => n.kind === "task").length,
      projectNodes: nodes.filter((n) => n.kind === "project").length,
      bottleneckNodes: nodes.filter((n) => n.isBottleneck).length,
    },
    isFocusedViewActive: autoFocused,
  };
}

/**
 * Computes upstream, downstream, and Phase 2 finding highlight sets for the graph.
 */
export function computeGraphHighlights(
  graph: DependencyGraphData,
  selectedNodeId: string | null,
  selectedFinding: IntelligenceFinding | null
): GraphHighlightState {
  const upstreamNodeIds = new Set<string>();
  const downstreamNodeIds = new Set<string>();
  const findingNodeIds = new Set<string>();
  const highlightedEdgeIds = new Set<string>();

  if (selectedNodeId && graph.nodeById.has(selectedNodeId)) {
    const incomingByNode = new Map<string, DependencyGraphEdge[]>();
    const outgoingByNode = new Map<string, DependencyGraphEdge[]>();

    for (const edge of graph.edges) {
      const inc = incomingByNode.get(edge.target) ?? [];
      inc.push(edge);
      incomingByNode.set(edge.target, inc);

      const out = outgoingByNode.get(edge.source) ?? [];
      out.push(edge);
      outgoingByNode.set(edge.source, out);
    }

    // BFS upstream
    const upQueue = [selectedNodeId];
    const upVisited = new Set<string>([selectedNodeId]);
    while (upQueue.length > 0) {
      const curr = upQueue.shift()!;
      for (const edge of incomingByNode.get(curr) ?? []) {
        highlightedEdgeIds.add(edge.id);
        if (!upVisited.has(edge.source)) {
          upVisited.add(edge.source);
          upstreamNodeIds.add(edge.source);
          upQueue.push(edge.source);
        }
      }
    }

    // BFS downstream
    const downQueue = [selectedNodeId];
    const downVisited = new Set<string>([selectedNodeId]);
    while (downQueue.length > 0) {
      const curr = downQueue.shift()!;
      for (const edge of outgoingByNode.get(curr) ?? []) {
        highlightedEdgeIds.add(edge.id);
        if (!downVisited.has(edge.target)) {
          downVisited.add(edge.target);
          downstreamNodeIds.add(edge.target);
          downQueue.push(edge.target);
        }
      }
    }
  }

  if (selectedFinding) {
    if (selectedFinding.affectedEmployee) {
      const empId = getEmployeeNodeId(selectedFinding.affectedEmployee.id);
      if (graph.nodeById.has(empId)) findingNodeIds.add(empId);
    }
    for (const taskRef of selectedFinding.affectedTasks) {
      const tskId = getTaskNodeId(taskRef.id);
      if (graph.nodeById.has(tskId)) findingNodeIds.add(tskId);
    }
    for (const projRef of selectedFinding.affectedProjects) {
      const prjId = getProjectNodeId(projRef.id);
      if (graph.nodeById.has(prjId)) findingNodeIds.add(prjId);
    }
    // Include approval nodes connected to any finding task
    for (const edge of graph.edges) {
      if (findingNodeIds.has(edge.source) || findingNodeIds.has(edge.target)) {
        const src = graph.nodeById.get(edge.source);
        const tgt = graph.nodeById.get(edge.target);
        if (src?.kind === "approval") findingNodeIds.add(src.id);
        if (tgt?.kind === "approval") findingNodeIds.add(tgt.id);
      }
    }
    for (const edge of graph.edges) {
      if (findingNodeIds.has(edge.source) && findingNodeIds.has(edge.target)) {
        highlightedEdgeIds.add(edge.id);
      }
    }
  }

  return {
    selectedNodeId,
    upstreamNodeIds,
    downstreamNodeIds,
    findingNodeIds,
    highlightedEdgeIds,
  };
}
