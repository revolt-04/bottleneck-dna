import type { DependencyRecord, Task } from "../../domain/types.ts";

/**
 * Deterministically derives DependencyRecord[] from tasks so task.dependsOnTaskIds
 * and dataset.dependencies are always 100% synchronized with zero invalid refs.
 */
export function buildDependencyRecords(tasks: readonly Task[]): DependencyRecord[] {
  const taskMap = new Map(tasks.map((t) => [t.id, t]));
  const records: DependencyRecord[] = [];
  for (const task of tasks) {
    for (const depId of task.dependsOnTaskIds) {
      const upstream = taskMap.get(depId);
      if (!upstream) continue;
      records.push({
        id: `dep-${depId}-to-${task.id}`,
        fromTaskId: depId,
        toTaskId: task.id,
        type:
          task.status === "blocked" && upstream.status !== "completed"
            ? "blocks"
            : "depends_on",
      });
    }
  }
  return records;
}

/**
 * Adds hours to an ISO UTC timestamp string deterministically.
 */
export function addHoursIso(baseIso: string, hours: number): string {
  const ms = Date.parse(baseIso) + hours * 60 * 60 * 1000;
  return new Date(ms).toISOString();
}
