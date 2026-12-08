import { roundOneDecimal } from "./rules.ts";
import type {
  AgencyImpactSummary,
  FindingImpact,
  NormalizedTask,
  ValidatedDataset,
} from "./types.ts";

export function isTaskStalled(task: NormalizedTask): boolean {
  return task.status === "blocked" || task.status === "waiting_approval";
}

export function getEffectiveTaskBlockedHours(task: NormalizedTask): number {
  if (!isTaskStalled(task)) return 0;
  if (task.blockedHours > 0) return task.blockedHours;
  if (task.status === "waiting_approval" && task.approvalWaitHours > 0) {
    return task.approvalWaitHours;
  }
  return 0;
}

export function deduplicateTasks(
  tasks: readonly NormalizedTask[]
): NormalizedTask[] {
  const uniqueById = new Map<string, NormalizedTask>();
  for (const task of tasks) {
    if (!uniqueById.has(task.id)) {
      uniqueById.set(task.id, task);
    }
  }
  return Array.from(uniqueById.values());
}

/**
 * Merges overlapping [startMs, endMs] intervals and returns total elapsed hours.
 * Prevents double-counting when multiple tasks are blocked simultaneously
 * during the same wall-clock window.
 */
export function mergeIntervalsToHours(
  intervals: readonly { readonly startMs: number; readonly endMs: number }[]
): number {
  const valid = intervals
    .filter(
      (i) =>
        Number.isFinite(i.startMs) &&
        Number.isFinite(i.endMs) &&
        i.endMs > i.startMs
    )
    .sort((a, b) => a.startMs - b.startMs);

  if (valid.length === 0) return 0;

  let mergedMs = 0;
  let currentStart = valid[0]!.startMs;
  let currentEnd = valid[0]!.endMs;

  for (let i = 1; i < valid.length; i++) {
    const next = valid[i]!;
    if (next.startMs <= currentEnd) {
      if (next.endMs > currentEnd) {
        currentEnd = next.endMs;
      }
    } else {
      mergedMs += currentEnd - currentStart;
      currentStart = next.startMs;
      currentEnd = next.endMs;
    }
  }
  mergedMs += currentEnd - currentStart;

  return roundOneDecimal(mergedMs / (1000 * 60 * 60));
}

export function computeFindingImpact(
  validated: ValidatedDataset,
  tasksInScope: readonly NormalizedTask[]
): FindingImpact {
  const uniqueTasks = deduplicateTasks(tasksInScope);
  const stalledTasks = uniqueTasks.filter(isTaskStalled);
  const blockedHours = roundOneDecimal(
    stalledTasks.reduce(
      (sum, task) => sum + getEffectiveTaskBlockedHours(task),
      0
    )
  );

  const projectIds = new Set(
    uniqueTasks
      .map((task) => task.projectId)
      .filter((projectId) => validated.projectById.has(projectId))
  );

  const employeeIds = new Set<string>();
  for (const task of uniqueTasks) {
    if (validated.memberById.has(task.assigneeId)) {
      employeeIds.add(task.assigneeId);
    }
    if (task.approverId && validated.memberById.has(task.approverId)) {
      employeeIds.add(task.approverId);
    }
  }

  const totalWeeklyCapacityHours = validated.members.reduce(
    (sum, member) => sum + Math.max(0, member.weeklyCapacityHours),
    0
  );
  const capacityExposurePct =
    totalWeeklyCapacityHours > 0
      ? roundOneDecimal((blockedHours / totalWeeklyCapacityHours) * 100)
      : 0;

  return {
    blockedTasks: stalledTasks.length,
    blockedHours,
    affectedProjects: projectIds.size,
    employeesInvolved: employeeIds.size,
    capacityExposurePct,
    formula: `Unique stalled tasks (${stalledTasks.length}) -> Σ effective blocked hours = ${blockedHours}h ÷ ${totalWeeklyCapacityHours}h weekly team capacity = ${capacityExposurePct}%`,
  };
}

/**
 * Computes agency-wide impact by:
 * 1) Deduplicating tasks by unique task ID (never double-counting across findings)
 * 2) Merging overlapping block-event intervals when closed overlapping timestamps exist
 *    (so 3 tasks blocked during the exact same 40h window = 120h naive vs 40h merged).
 */
export function computeAgencyImpact(
  validated: ValidatedDataset
): AgencyImpactSummary {
  const uniqueTasks = deduplicateTasks(validated.tasks);
  const stalledTasks = uniqueTasks.filter(isTaskStalled);
  const naiveTaskBlockedHours = roundOneDecimal(
    stalledTasks.reduce(
      (sum, task) => sum + getEffectiveTaskBlockedHours(task),
      0
    )
  );

  // Check closed overlapping block intervals on currently stalled tasks
  const stalledTaskIdSet = new Set(stalledTasks.map((t) => t.id));
  const rawEvents = (validated.source.events ?? []).filter(
    (e) => stalledTaskIdSet.has(e.taskId) && e.startedAt && e.endedAt
  );

  let naiveBlockedHours = naiveTaskBlockedHours;
  let mergedBlockedHours = naiveTaskBlockedHours;
  let hasOverlappingIntervals = false;

  if (rawEvents.length >= 2) {
    const intervals = rawEvents.map((e) => ({
      startMs: Date.parse(e.startedAt),
      endMs: Date.parse(e.endedAt as string),
    }));
    const eventNaive = roundOneDecimal(
      rawEvents.reduce((sum, e) => sum + Math.max(0, e.durationHours), 0)
    );
    const eventMerged = mergeIntervalsToHours(intervals);

    if (eventMerged > 0 && eventMerged < eventNaive) {
      naiveBlockedHours = eventNaive;
      mergedBlockedHours = eventMerged;
      hasOverlappingIntervals = true;
    }
  }

  const totalBlockedHours = mergedBlockedHours;

  const affectedProjectIds = new Set(
    stalledTasks
      .map((task) => task.projectId)
      .filter((projectId) => validated.projectById.has(projectId))
  );

  const employeesInvolvedIds = new Set<string>();
  for (const task of stalledTasks) {
    if (validated.memberById.has(task.assigneeId)) {
      employeesInvolvedIds.add(task.assigneeId);
    }
    if (task.approverId && validated.memberById.has(task.approverId)) {
      employeesInvolvedIds.add(task.approverId);
    }
  }

  const totalWeeklyCapacityHours = validated.members.reduce(
    (sum, member) => sum + Math.max(0, member.weeklyCapacityHours),
    0
  );

  const capacityExposurePct =
    totalWeeklyCapacityHours > 0
      ? roundOneDecimal((totalBlockedHours / totalWeeklyCapacityHours) * 100)
      : 0;

  return {
    totalBlockedTasks: stalledTasks.length,
    totalBlockedHours,
    naiveBlockedHours,
    mergedBlockedHours,
    hasOverlappingIntervals,
    affectedProjects: affectedProjectIds.size,
    totalProjects: validated.projects.length,
    employeesInvolved: employeesInvolvedIds.size,
    totalEmployees: validated.members.length,
    totalWeeklyCapacityHours,
    capacityExposurePct,
    deduplicatedTaskIds: stalledTasks.map((task) => task.id),
    formulas: {
      blockedTasks:
        "Count(unique tasks where status ∈ {blocked, waiting_approval})",
      blockedHours: hasOverlappingIntervals
        ? `Merged elapsed = Union([start, end] across ${rawEvents.length} overlapping intervals) = ${mergedBlockedHours}h (Naive sum = ${naiveBlockedHours}h)`
        : "Σ(effectiveBlockedHours(task) across unique stalled task IDs — each task counted at most once)",
      intervalMerge:
        "Sort intervals by start time → merge where next.start ≤ current.end → Σ(mergedEnd − mergedStart)",
      capacityExposure:
        "(Total Merged Blocked Hours ÷ Σ Team Weekly Capacity Hours) × 100",
    },
    assumptions: [
      "Each stalled task is counted once by unique task ID, even when it appears in multiple findings.",
      hasOverlappingIntervals
        ? `Overlapping wall-clock block windows are merged (${naiveBlockedHours}h naive sum → ${mergedBlockedHours}h merged elapsed) to prevent double-counting concurrent waits.`
        : "Effective blocked hours use logged `blockedHours` (or `approvalWaitHours` when a waiting-approval task has 0 logged blockedHours).",
      "Capacity exposure compares merged blocked hours against one standard weekly agency capacity baseline (sum of `weeklyCapacityHours`).",
    ],
  };
}
