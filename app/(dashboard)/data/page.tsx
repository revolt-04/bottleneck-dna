import type { Metadata } from "next";
import Link from "next/link";
import { DemoDataInspector } from "@/components/data/demo-data-inspector";
import { BrandPaletteDots } from "@/components/ui/brand-aura";
import { DEMO_AGENCY_DATASET } from "@/lib/data/demo-agency";

export const metadata: Metadata = {
  title: "Demo Agency Data",
  description:
    "Inspect the raw projects, tasks, dependencies, and approval gates behind Northstar Creative Studio's live BOTTLENECK DNA metrics.",
};

export default function DemoDataPage() {
  const { agencyName, teamSize, projects, tasks, members, dataLabel } =
    DEMO_AGENCY_DATASET;

  return (
    <div className="space-y-6">
      <section className="flex flex-col gap-3 sm:flex-row sm:items-end sm:justify-between">
        <div>
          <div className="flex items-center gap-2">
            <span className="font-mono text-[11px] font-semibold uppercase tracking-[0.12em] text-[#7A7368]">
              Source Record Inspector · {dataLabel}
            </span>
            <BrandPaletteDots variant="cycle" />
          </div>
          <h1 className="font-editorial mt-1.5 text-3xl font-semibold tracking-tight text-[#171614] sm:text-4xl">
            {agencyName} — Raw Dataset
          </h1>
          <p className="mt-1.5 max-w-2xl text-sm text-[#6A645C]">
            Every KPI and bottleneck on the Overview Dashboard is computed
            directly from these {tasks.length} tasks, {projects.length} projects,
            and {teamSize} roles. Filter below to verify any formula by hand.
          </p>
        </div>

        <Link
          href="/"
          className="inline-flex shrink-0 items-center rounded-full border border-[#DDD6C8] bg-white px-4 py-2 text-xs font-semibold text-[#171614] shadow-[0_1px_2px_rgba(23,22,20,0.03)] transition-colors hover:bg-[#F4F0E8]"
        >
          ← Back to Overview
        </Link>
      </section>

      {/* Summary Chips */}
      <dl className="grid grid-cols-2 gap-3 sm:grid-cols-4">
        <div className="rounded-[20px] border border-[#E6E0D5] bg-white p-4">
          <dt className="text-xs font-medium text-[#7A7368]">Team Roles</dt>
          <dd className="font-editorial mt-1 text-3xl font-semibold tabular-nums text-[#171614]">
            {members.length}
          </dd>
        </div>
        <div className="rounded-[20px] border border-[#E6E0D5] bg-white p-4">
          <dt className="text-xs font-medium text-[#7A7368]">
            Active Projects
          </dt>
          <dd className="font-editorial mt-1 text-3xl font-semibold tabular-nums text-[#171614]">
            {projects.length}
          </dd>
        </div>
        <div className="rounded-[20px] border border-[#E6E0D5] bg-white p-4">
          <dt className="text-xs font-medium text-[#7A7368]">Tracked Tasks</dt>
          <dd className="font-editorial mt-1 text-3xl font-semibold tabular-nums text-[#171614]">
            {tasks.length}
          </dd>
        </div>
        <div className="rounded-[20px] border border-[#E6E0D5] bg-white p-4">
          <dt className="text-xs font-medium text-[#7A7368]">
            Approval-Gated Tasks
          </dt>
          <dd className="font-editorial mt-1 text-3xl font-semibold tabular-nums text-[#171614]">
            {tasks.filter((task) => task.requiresApproval).length}
          </dd>
        </div>
      </dl>

      <DemoDataInspector dataset={DEMO_AGENCY_DATASET} />
    </div>
  );
}
