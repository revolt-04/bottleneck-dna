import type { ProjectImpactRow, ProjectStatus } from "@/lib/domain/types";
import { formatIndianDate } from "@/lib/format";

const PROJECT_STATUS_STYLES: Record<
  ProjectStatus,
  { badge: string; iconBg: string; iconText: string; label: string }
> = {
  delayed: {
    badge: "border-[#F1C9C0] bg-[#FDF1EE] text-[#A52E18]",
    iconBg: "bg-[#171614] text-[#FAF8F4]",
    iconText: "!",
    label: "Delayed",
  },
  at_risk: {
    badge: "border-[#E9D7B0] bg-[#FDF6E7] text-[#855A10]",
    iconBg: "bg-[#EFEAE1] text-[#171614]",
    iconText: "~",
    label: "At risk",
  },
  on_track: {
    badge: "border-[#C2DFD5] bg-[#EDF7F3] text-[#115E4D]",
    iconBg: "bg-[#7CE843] text-[#171614]",
    iconText: "✓",
    label: "On track",
  },
};

interface ProjectImpactTableProps {
  rows: readonly ProjectImpactRow[];
}

export function ProjectImpactTable({ rows }: ProjectImpactTableProps) {
  if (rows.length === 0) {
    return (
      <div className="rounded-[24px] border border-dashed border-[#DDD6C8] bg-white p-8 text-center text-sm text-[#6A645C]">
        No active projects found in this dataset.
      </div>
    );
  }

  return (
    <div className="overflow-hidden rounded-[24px] border border-[#E6E0D5] bg-white p-3 shadow-[0_1px_3px_rgba(23,22,20,0.03)] sm:p-4">
      <div className="overflow-x-auto">
        <table className="min-w-full border-separate border-spacing-y-1 text-left text-sm">
          <thead>
            <tr className="bg-[#F6F2EA] text-xs font-semibold text-[#6A645C]">
              <th scope="col" className="rounded-l-xl px-4 py-3">
                Project
              </th>
              <th scope="col" className="px-4 py-3">
                Status
              </th>
              <th scope="col" className="px-4 py-3 text-right">
                Stalled Tasks
              </th>
              <th scope="col" className="px-4 py-3 text-right">
                Blocked Hours
              </th>
              <th scope="col" className="px-4 py-3 text-right">
                Avg. Approval Wait
              </th>
              <th scope="col" className="rounded-r-xl px-4 py-3">
                Primary Structural Constraint
              </th>
            </tr>
          </thead>
          <tbody className="divide-y divide-[#F2EDE3]">
            {rows.map((row) => {
              const statusStyle = PROJECT_STATUS_STYLES[row.status];
              const stalledCount = row.blockedTasks + row.waitingApprovalTasks;

              return (
                <tr
                  key={row.projectId}
                  className="transition-colors hover:bg-[#FAF8F4]"
                >
                  <td className="px-4 py-3.5">
                    <div className="flex items-center gap-3">
                      <span
                        aria-hidden="true"
                        className={`flex h-8 w-8 shrink-0 items-center justify-center rounded-xl font-mono text-xs font-bold ${statusStyle.iconBg}`}
                      >
                        {statusStyle.iconText}
                      </span>
                      <div className="min-w-0">
                        <p className="font-semibold text-[#171614]">
                          {row.projectName}
                        </p>
                        <p className="text-xs text-[#7A7368]">
                          {row.client} · Due {formatIndianDate(row.dueDate)}
                        </p>
                      </div>
                    </div>
                  </td>
                  <td className="whitespace-nowrap px-4 py-3.5">
                    <span
                      className={`inline-flex rounded-full border px-2.5 py-0.5 text-xs font-semibold ${statusStyle.badge}`}
                    >
                      {statusStyle.label}
                    </span>
                  </td>
                  <td className="whitespace-nowrap px-4 py-3.5 text-right tabular-nums text-[#2E2B27]">
                    <span className="font-semibold">{stalledCount}</span>
                    <span className="text-xs text-[#8A8276]">
                      {" "}
                      / {row.totalTasks}
                    </span>
                  </td>
                  <td className="whitespace-nowrap px-4 py-3.5 text-right font-semibold tabular-nums text-[#171614]">
                    {row.blockedHours}h
                  </td>
                  <td className="whitespace-nowrap px-4 py-3.5 text-right tabular-nums text-[#4C463E]">
                    {row.avgApprovalWaitHours !== null
                      ? `${row.avgApprovalWaitHours}h`
                      : "—"}
                  </td>
                  <td className="px-4 py-3.5 text-xs text-[#5E584F]">
                    {row.primaryConstraint}
                  </td>
                </tr>
              );
            })}
          </tbody>
        </table>
      </div>
    </div>
  );
}
