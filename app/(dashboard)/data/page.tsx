"use client";

import Link from "next/link";
import { DemoDataInspector } from "@/components/data/demo-data-inspector";
import { BrandPaletteDots } from "@/components/ui/brand-aura";
import { useWorkspace } from "@/components/workspace/workspace-provider";

export default function DemoDataPage() {
  const {
    isAuthenticated,
    workspace,
    workspaces,
    setWorkspaceSlug,
    buildWorkspaceHref,
  } = useWorkspace();

  return (
    <div className="space-y-7">
      <section className="flex flex-col gap-3 sm:flex-row sm:items-end sm:justify-between">
        <div>
          <div className="flex items-center gap-2">
            <span className="font-mono text-[11px] font-semibold uppercase tracking-[0.12em] text-[#7A7368]">
              Source Record Inspector · {workspace.dataLabel}
            </span>
            <BrandPaletteDots variant="cycle" />
          </div>
          <h1 className="font-editorial mt-1.5 text-3xl font-semibold tracking-tight text-[#171614] sm:text-4xl">
            {workspace.name} — Raw Dataset
          </h1>
          <p className="mt-1 text-xs text-[#6A645C]">
            {workspace.name}, {workspace.city} · {workspace.tasks.length} tasks
            · {workspace.projects.length} projects ·{" "}
            {workspace.approvals.length} approvals · ref{" "}
            {workspace.referenceDate} (IST).
          </p>
        </div>

        <Link
          href={buildWorkspaceHref("/")}
          className="inline-flex shrink-0 items-center rounded-full border border-[#DDD6C8] bg-white px-4 py-2 text-xs font-semibold text-[#171614] shadow-[0_1px_2px_rgba(23,22,20,0.03)] transition-colors hover:bg-[#F4F0E8]"
        >
          ← Back to Overview
        </Link>
      </section>

      {/* All 5 Demo Datasets Registry Table (Demo Mode only) */}
      {!isAuthenticated ? (
        <section aria-labelledby="all-datasets-heading" className="space-y-3">
        <div>
          <h2
            id="all-datasets-heading"
            className="font-editorial text-2xl font-semibold text-[#171614]"
          >
            All 5 Demo Workspaces
          </h2>
          <p className="text-xs text-[#6A645C]">
            Switch instantly between five distinct agency scenarios without
            reloading.
          </p>
        </div>

        <div className="overflow-hidden rounded-[24px] border border-[#E6E0D5] bg-white p-3 shadow-[0_1px_3px_rgba(23,22,20,0.03)] sm:p-4">
          <div className="overflow-x-auto">
            <table className="min-w-full border-separate border-spacing-y-1 text-left text-sm">
              <thead>
                <tr className="bg-[#F6F2EA] text-xs font-semibold text-[#6A645C]">
                  <th scope="col" className="rounded-l-xl px-4 py-3">
                    Workspace
                  </th>
                  <th scope="col" className="px-4 py-3">
                    Scenario
                  </th>
                  <th scope="col" className="px-4 py-3 text-right">
                    Team
                  </th>
                  <th scope="col" className="px-4 py-3 text-right">
                    Projects
                  </th>
                  <th scope="col" className="px-4 py-3 text-right">
                    Tasks
                  </th>
                  <th scope="col" className="px-4 py-3 text-right">
                    Approvals
                  </th>
                  <th scope="col" className="rounded-r-xl px-4 py-3 text-right">
                    Action
                  </th>
                </tr>
              </thead>
              <tbody className="divide-y divide-[#F2EDE3]">
                {workspaces.map((ws) => {
                  const isActive = ws.slug === workspace.slug;
                  return (
                    <tr
                      key={ws.slug}
                      className={
                        isActive ? "bg-[#FAF8F4]" : "hover:bg-[#FAF8F4]/70"
                      }
                    >
                      <td className="px-4 py-3">
                        <div className="flex items-center gap-2.5">
                          <span
                            className="h-2.5 w-2.5 shrink-0 rounded-full"
                            style={{ backgroundColor: ws.accentColor }}
                            aria-hidden="true"
                          />
                          <div>
                            <p className="font-semibold text-[#171614]">
                              {ws.name}
                            </p>
                            <p className="text-[11px] text-[#7A7368]">
                              {ws.city} ·{" "}
                              <span className="font-mono">{ws.slug}</span>
                            </p>
                          </div>
                        </div>
                      </td>
                      <td className="px-4 py-3 text-xs text-[#4C463E]">
                        {ws.scenarioTag}
                      </td>
                      <td className="px-4 py-3 text-right font-mono text-xs tabular-nums text-[#171614]">
                        {ws.headcount}
                      </td>
                      <td className="px-4 py-3 text-right font-mono text-xs tabular-nums text-[#171614]">
                        {ws.projects.length}
                      </td>
                      <td className="px-4 py-3 text-right font-mono text-xs tabular-nums text-[#171614]">
                        {ws.tasks.length}
                      </td>
                      <td className="px-4 py-3 text-right font-mono text-xs tabular-nums text-[#171614]">
                        {ws.approvals.length}
                      </td>
                      <td className="px-4 py-3 text-right">
                        {isActive ? (
                          <span className="inline-flex rounded-full border border-[#C2DFD5] bg-[#EDF7F3] px-3 py-1 text-xs font-semibold text-[#115E4D]">
                            Active ✓
                          </span>
                        ) : (
                          <button
                            type="button"
                            onClick={() => setWorkspaceSlug(ws.slug)}
                            className="rounded-full border border-[#DDD6C8] bg-white px-3 py-1 text-xs font-semibold text-[#171614] transition-colors hover:bg-[#171614] hover:text-[#FAF8F4]"
                          >
                            Switch to this
                          </button>
                        )}
                      </td>
                    </tr>
                  );
                })}
              </tbody>
            </table>
          </div>
        </div>
      </section>
      ) : null}

      {/* Active Workspace Summary Chips */}
      <dl className="grid grid-cols-2 gap-3 sm:grid-cols-4">
        <div className="rounded-[20px] border border-[#E6E0D5] bg-white p-4">
          <dt className="text-xs font-medium text-[#7A7368]">Team Roles</dt>
          <dd className="font-editorial mt-1 text-3xl font-semibold tabular-nums text-[#171614]">
            {workspace.employees.length}
          </dd>
        </div>
        <div className="rounded-[20px] border border-[#E6E0D5] bg-white p-4">
          <dt className="text-xs font-medium text-[#7A7368]">
            Active Projects
          </dt>
          <dd className="font-editorial mt-1 text-3xl font-semibold tabular-nums text-[#171614]">
            {workspace.projects.length}
          </dd>
        </div>
        <div className="rounded-[20px] border border-[#E6E0D5] bg-white p-4">
          <dt className="text-xs font-medium text-[#7A7368]">Tracked Tasks</dt>
          <dd className="font-editorial mt-1 text-3xl font-semibold tabular-nums text-[#171614]">
            {workspace.tasks.length}
          </dd>
        </div>
        <div className="rounded-[20px] border border-[#E6E0D5] bg-white p-4">
          <dt className="text-xs font-medium text-[#7A7368]">
            Approval Records
          </dt>
          <dd className="font-editorial mt-1 text-3xl font-semibold tabular-nums text-[#171614]">
            {workspace.approvals.length}
          </dd>
        </div>
      </dl>

      <DemoDataInspector key={workspace.slug} dataset={workspace} />
    </div>
  );
}
