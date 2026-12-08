import type { AgencyDataset, TaskPriority } from "../domain/types.ts";
import type {
  FindingSeverity,
  IntelligenceConfig,
  NormalizedTask,
  ValidatedDataset,
  ValidationWarning,
} from "./types.ts";

export const DEFAULT_INTELLIGENCE_CONFIG: IntelligenceConfig = {
  referenceDateIso: "2026-12-08",
  approvalConcentration: {
    minPendingApprovals: 3,
    minSharePct: 45,
    highSharePct: 60,
    criticalSharePct: 75,
  },
  dependencyConcentration: {
    minDependentTasks: 3,
    minSharePct: 25,
    highDependentTasks: 5,
    criticalDependentTasks: 7,
  },
  longWaitingTimes: {
    defaultThresholdHours: 24,
    highPriorityThresholdHours: 18,
    criticalPriorityThresholdHours: 12,
    urgentDueWithinDays: 4,
  },
  repeatedBlocking: {
    minRecurringEvents: 3,
    minDistinctProjects: 2,
    minProjectDependencyDelays: 3,
  },
  singlePointOfFailure: {
    minImpactedTasks: 3,
    minAffectedProjects: 2,
  },
};

export const SEVERITY_ORDER: Readonly<Record<FindingSeverity, number>> = {
  critical: 0,
  high: 1,
  medium: 2,
  low: 3,
};

export function roundOneDecimal(value: number): number {
  return Math.round(value * 10) / 10;
}

export function mergeIntelligenceConfig(
  overrides?: Partial<IntelligenceConfig>
): IntelligenceConfig {
  if (!overrides) return DEFAULT_INTELLIGENCE_CONFIG;
  return {
    referenceDateIso:
      overrides.referenceDateIso ?? DEFAULT_INTELLIGENCE_CONFIG.referenceDateIso,
    approvalConcentration: {
      ...DEFAULT_INTELLIGENCE_CONFIG.approvalConcentration,
      ...overrides.approvalConcentration,
    },
    dependencyConcentration: {
      ...DEFAULT_INTELLIGENCE_CONFIG.dependencyConcentration,
      ...overrides.dependencyConcentration,
    },
    longWaitingTimes: {
      ...DEFAULT_INTELLIGENCE_CONFIG.longWaitingTimes,
      ...overrides.longWaitingTimes,
    },
    repeatedBlocking: {
      ...DEFAULT_INTELLIGENCE_CONFIG.repeatedBlocking,
      ...overrides.repeatedBlocking,
    },
    singlePointOfFailure: {
      ...DEFAULT_INTELLIGENCE_CONFIG.singlePointOfFailure,
      ...overrides.singlePointOfFailure,
    },
  };
}

/**
 * Validates and normalizes an agency dataset before running any detection rules.
 * - Handles missing/empty arrays safely.
 * - Deduplicates repeated task dependency IDs.
 * - Drops invalid task references and self-dependencies while recording warnings.
 * - Flags missing employee or project references without crashing.
 * - Clamps negative durations to 0 while recording warnings.
 */
export function validateAndNormalizeDataset(
  dataset: AgencyDataset
): ValidatedDataset {
  const warnings: ValidationWarning[] = [];
  const members = Array.isArray(dataset?.members) ? dataset.members : [];
  const projects = Array.isArray(dataset?.projects) ? dataset.projects : [];
  const rawTasks = Array.isArray(dataset?.tasks) ? dataset.tasks : [];

  const memberById = new Map(members.map((member) => [member.id, member]));
  const projectById = new Map(projects.map((project) => [project.id, project]));
  const validTaskIds = new Set(rawTasks.map((task) => task.id));

  const normalizedTasks: NormalizedTask[] = rawTasks.map((task) => {
    if (!projectById.has(task.projectId)) {
      warnings.push({
        code: "INVALID_PROJECT_REFERENCE",
        recordId: task.id,
        message: `Task ${task.id} references unknown project "${task.projectId}".`,
      });
    }

    if (!memberById.has(task.assigneeId)) {
      warnings.push({
        code: "MISSING_EMPLOYEE",
        recordId: task.id,
        message: `Task ${task.id} references missing assignee "${task.assigneeId}".`,
      });
    }

    if (task.approverId && !memberById.has(task.approverId)) {
      warnings.push({
        code: "MISSING_EMPLOYEE",
        recordId: task.id,
        message: `Task ${task.id} references missing approver "${task.approverId}".`,
      });
    }

    const seenDeps = new Set<string>();
    const cleanDeps: string[] = [];
    const rawDeps = Array.isArray(task.dependsOnTaskIds)
      ? task.dependsOnTaskIds
      : [];

    for (const depId of rawDeps) {
      if (depId === task.id || !validTaskIds.has(depId)) {
        warnings.push({
          code: "INVALID_TASK_REFERENCE",
          recordId: task.id,
          message: `Task ${task.id} references invalid dependency "${depId}".`,
        });
        continue;
      }
      if (seenDeps.has(depId)) {
        warnings.push({
          code: "DUPLICATE_DEPENDENCY",
          recordId: task.id,
          message: `Task ${task.id} listed duplicate dependency "${depId}" (deduplicated).`,
        });
        continue;
      }
      seenDeps.add(depId);
      cleanDeps.push(depId);
    }

    let blockedHours = Number.isFinite(task.blockedHours) ? task.blockedHours : 0;
    if (blockedHours < 0) {
      warnings.push({
        code: "NEGATIVE_DURATION",
        recordId: task.id,
        message: `Task ${task.id} had negative blockedHours (${blockedHours}); clamped to 0.`,
      });
      blockedHours = 0;
    }

    let approvalWaitHours = Number.isFinite(task.approvalWaitHours)
      ? task.approvalWaitHours
      : 0;
    if (approvalWaitHours < 0) {
      warnings.push({
        code: "NEGATIVE_DURATION",
        recordId: task.id,
        message: `Task ${task.id} had negative approvalWaitHours (${approvalWaitHours}); clamped to 0.`,
      });
      approvalWaitHours = 0;
    }

    const priority: TaskPriority = task.priority ?? "medium";

    return {
      ...task,
      priority,
      dependsOnTaskIds: cleanDeps,
      blockedHours,
      approvalWaitHours,
    };
  });

  const taskById = new Map(normalizedTasks.map((task) => [task.id, task]));

  return {
    source: dataset,
    members,
    projects,
    tasks: normalizedTasks,
    memberById,
    projectById,
    taskById,
    warnings,
  };
}

export interface SeverityEvaluationInput {
  readonly concentrationPct?: number;
  readonly criticalTasksCount: number;
  readonly affectedProjectsCount: number;
  readonly blockedHours: number;
  readonly hasNoBackup?: boolean;
  readonly overdueOrUrgent?: boolean;
}

export interface SeverityEvaluation {
  readonly severity: FindingSeverity;
  readonly rationale: string;
}

/**
 * Transparent, rule-based severity classification engine.
 * Every severity level is justified by explicit operational thresholds.
 */
export function classifySeverity(
  input: SeverityEvaluationInput
): SeverityEvaluation {
  const {
    concentrationPct = 0,
    criticalTasksCount,
    affectedProjectsCount,
    blockedHours,
    hasNoBackup = false,
    overdueOrUrgent = false,
  } = input;

  if (
    (concentrationPct >= 70 &&
      (criticalTasksCount >= 1 || affectedProjectsCount >= 3)) ||
    (hasNoBackup && affectedProjectsCount >= 4 && blockedHours >= 40) ||
    (criticalTasksCount >= 2 && affectedProjectsCount >= 3 && blockedHours >= 50)
  ) {
    return {
      severity: "critical",
      rationale: `Critical: high structural exposure (${affectedProjectsCount} projects, ${blockedHours}h blocked${criticalTasksCount > 0 ? `, ${criticalTasksCount} critical tasks` : ""}${hasNoBackup ? ", no backup coverage" : ""}).`,
    };
  }

  if (
    concentrationPct >= 50 ||
    (affectedProjectsCount >= 3 && blockedHours >= 24) ||
    (hasNoBackup && affectedProjectsCount >= 2 && blockedHours >= 20) ||
    (criticalTasksCount >= 1 && overdueOrUrgent && blockedHours >= 16)
  ) {
    return {
      severity: "high",
      rationale: `High: significant cross-project or priority delay (${affectedProjectsCount} project${affectedProjectsCount === 1 ? "" : "s"}, ${blockedHours}h blocked).`,
    };
  }

  if (blockedHours >= 12 || affectedProjectsCount >= 2 || criticalTasksCount >= 1) {
    return {
      severity: "medium",
      rationale: `Medium: measurable operational delay (${blockedHours}h blocked across ${affectedProjectsCount} project${affectedProjectsCount === 1 ? "" : "s"}) that remains manageable with targeted routing changes.`,
    };
  }

  return {
    severity: "low",
    rationale: `Low: localized informational risk (${blockedHours}h blocked) with limited cross-project spread.`,
  };
}
