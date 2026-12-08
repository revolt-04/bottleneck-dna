"use client";

import { useMemo, useState } from "react";
import type { AgencyDataset, TaskStatus } from "@/lib/domain/types";

const STATUS_OPTIONS: { value: "all" | TaskStatus; label: string }[] = [
  { value: "all", label: "All statuses" },
  { value: "waiting_approval", label: "Waiting approval" },
  { value: "blocked", label: "Blocked" },
  { value: "in_progress", label: "In progress" },
  { value: "queued", label: "Queued" },
  { value: "completed", label: "Completed" },
];

const TASK_STATUS_STYLE: Record<TaskStatus, string> = {
  waiting_approval: "border-[#E9D7B0] bg-[#FDF6E7] text-[#855A10]",
  blocked: "border-[#F1C9C0] bg-[#FDF1EE] text-[#A52E18]",
  in_progress: "border-[#C7D7F5] bg-[#EFF4FD] text-[#1B4FD8]",
  queued: "border-[#DFD8CA] bg-[#F4F0E8] text-[#5E584F]",
  completed: "border-[#C2DFD5] bg-[#EDF7F3] text-[#115E4D]",
};

const TASK_STATUS_LABEL: Record<TaskStatus, string> = {
  waiting_approval: "Waiting approval",
  blocked: "Blocked",
  in_progress: "In progress",
  queued: "Queued",
  completed: "Completed",
};

interface DemoDataInspectorProps {
  dataset: AgencyDataset;
}

export function DemoDataInspector({ dataset }: DemoDataInspectorProps) {
  const [statusFilter, setStatusFilter] = useState<"all" | TaskStatus>("all");
  const [projectFilter, setProjectFilter] = useState<string>("all");

  const memberMap = useMemo(
    () => new Map(dataset.members.map((member) => [member.id, member])),
    [dataset.members]
  );
  const projectMap = useMemo(
    () => new Map(dataset.projects.map((project) => [project.id, project])),
    [dataset.projects]
  );

  const filteredTasks = useMemo(() => {
    return dataset.tasks.filter((task) => {
      if (statusFilter !== "all" && task.status !== statusFilter) return false;
      if (projectFilter !== "all" && task.projectId !== projectFilter) return false;
      return true;
    });
  }, [dataset.tasks, statusFilter, projectFilter]);

  const filteredBlockedHours = useMemo(
    () => filteredTasks.reduce((sum, task) => sum + task.blockedHours, 0),
    [filteredTasks]
  );

  return (
    <div className="space-y-4">
      {/* Filter bar */}
      <div className="flex flex-col gap-3 rounded-[22px] border border-[#E6E0D5] bg-white p-4 sm:flex-row sm:items-center sm:justify-between">
        <div className="flex flex-wrap items-center gap-3">
          <div>
            <label
              htmlFor="status-filter"
              className="mb-1 block font-mono text-[10px] font-semibold uppercase tracking-[0.12em] text-[#7A7368]"
            >
              Task Status
            </label>
            <select
              id="status-filter"
              value={statusFilter}
              onChange={(event) =>
                setStatusFilter(event.target.value as "all" | TaskStatus)
              }
              className="rounded-xl border border-[#DDD6C8] bg-[#FAF8F4] px-3 py-1.5 text-sm text-[#171614] focus:border-[#171614] focus:outline-none"
            >
              {STATUS_OPTIONS.map((opt) => (
                <option key={opt.value} value={opt.value}>
                  {opt.label}
                </option>
              ))}
            </select>
          </div>

          <div>
            <label
              htmlFor="project-filter"
              className="mb-1 block font-mono text-[10px] font-semibold uppercase tracking-[0.12em] text-[#7A7368]"
            >
              Project
            </label>
            <select
              id="project-filter"
              value={projectFilter}
              onChange={(event) => setProjectFilter(event.target.value)}
              className="rounded-xl border border-[#DDD6C8] bg-[#FAF8F4] px-3 py-1.5 text-sm text-[#171614] focus:border-[#171614] focus:outline-none"
            >
              <option value="all">
                All projects ({dataset.projects.length})
              </option>
              {dataset.projects.map((project) => (
                <option key={project.id} value={project.id}>
                  {project.name}
                </option>
              ))}
            </select>
          </div>
        </div>

        <div className="flex items-center gap-4 text-xs text-[#6A645C]">
          <span>
            Showing{" "}
            <strong className="font-semibold text-[#171614] tabular-nums">
              {filteredTasks.length}
            </strong>{" "}
            of {dataset.tasks.length} tasks
          </span>
          <span>
            Filtered blocked hours:{" "}
            <strong className="font-semibold text-[#171614] tabular-nums">
              {filteredBlockedHours}h
            </strong>
          </span>
        </div>
      </div>

      {/* Data Table */}
      <div className="overflow-hidden rounded-[24px] border border-[#E6E0D5] bg-white p-3 shadow-[0_1px_3px_rgba(23,22,20,0.03)] sm:p-4">
        {filteredTasks.length === 0 ? (
          <div className="p-8 text-center text-sm text-[#6A645C]">
            No tasks match the selected filters.
          </div>
        ) : (
          <div className="overflow-x-auto">
            <table className="min-w-full border-separate border-spacing-y-1 text-left text-sm">
              <thead>
                <tr className="bg-[#F6F2EA] text-xs font-semibold text-[#6A645C]">
                  <th scope="col" className="rounded-l-xl px-4 py-3">
                    Task &amp; Project
                  </th>
                  <th scope="col" className="px-4 py-3">
                    Status
                  </th>
                  <th scope="col" className="px-4 py-3">
                    Owner Role
                  </th>
                  <th scope="col" className="px-4 py-3">
                    Approval Gate
                  </th>
                  <th scope="col" className="px-4 py-3 text-right">
                    Deps
                  </th>
                  <th scope="col" className="px-4 py-3 text-right">
                    Blocked Hrs
                  </th>
                  <th scope="col" className="rounded-r-xl px-4 py-3 text-right">
                    Wait Hrs
                  </th>
                </tr>
              </thead>
              <tbody className="divide-y divide-[#F2EDE3]">
                {filteredTasks.map((task) => {
                  const project = projectMap.get(task.projectId);
                  const assignee = memberMap.get(task.assigneeId);
                  const approver = task.approverId
                    ? memberMap.get(task.approverId)
                    : null;

                  return (
                    <tr
                      key={task.id}
                      className="transition-colors hover:bg-[#FAF8F4]"
                    >
                      <td className="px-4 py-3">
                        <p className="font-medium text-[#171614]">
                          {task.title}
                        </p>
                        <p className="text-xs text-[#7A7368]">
                          {project?.name ?? task.projectId} ·{" "}
                          <span className="font-mono">{task.id}</span>
                        </p>
                      </td>
                      <td className="whitespace-nowrap px-4 py-3">
                        <span
                          className={`inline-flex rounded-full border px-2.5 py-0.5 text-xs font-semibold ${
                            TASK_STATUS_STYLE[task.status]
                          }`}
                        >
                          {TASK_STATUS_LABEL[task.status]}
                        </span>
                      </td>
                      <td className="px-4 py-3 text-xs text-[#4C463E]">
                        <p className="font-medium text-[#171614]">
                          {assignee?.role ?? task.assigneeId}
                        </p>
                        <p className="text-[#7A7368]">
                          {assignee?.name} · {assignee?.department}
                        </p>
                      </td>
                      <td className="px-4 py-3 text-xs text-[#4C463E]">
                        {task.requiresApproval && approver ? (
                          <div>
                            <p className="font-medium text-[#171614]">
                              {approver.name} (
                              {approver.approvalAuthority.replace("_", " ")})
                            </p>
                            <p className="capitalize text-[#7A7368]">
                              Tier: {task.approvalTier ?? "standard"}
                            </p>
                          </div>
                        ) : (
                          <span className="text-[#9E968A]">None</span>
                        )}
                      </td>
                      <td className="whitespace-nowrap px-4 py-3 text-right font-mono text-xs tabular-nums text-[#4C463E]">
                        {task.dependsOnTaskIds.length}
                      </td>
                      <td className="whitespace-nowrap px-4 py-3 text-right font-semibold tabular-nums text-[#171614]">
                        {task.blockedHours}h
                      </td>
                      <td className="whitespace-nowrap px-4 py-3 text-right tabular-nums text-[#4C463E]">
                        {task.approvalWaitHours}h
                      </td>
                    </tr>
                  );
                })}
              </tbody>
            </table>
          </div>
        )}
      </div>
    </div>
  );
}
