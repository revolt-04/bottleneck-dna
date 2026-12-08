"use client";

import Link from "next/link";
import { DependencyMapWorkspace } from "@/components/graph/dependency-map-workspace";
import { BrandPaletteDots } from "@/components/ui/brand-aura";
import { useWorkspace } from "@/components/workspace/workspace-provider";

export default function DependencyMapPage() {
  const { workspace, intelligence, buildWorkspaceHref } = useWorkspace();

  return (
    <div className="space-y-6">
      <section className="flex flex-col gap-3 sm:flex-row sm:items-end sm:justify-between">
        <div>
          <div className="flex items-center gap-2">
            <span className="font-mono text-[11px] font-semibold uppercase tracking-[0.12em] text-[#7A7368]">
              {workspace.name} · {workspace.scenarioTag} · {workspace.dataLabel}
            </span>
            <BrandPaletteDots variant="cycle" />
          </div>
          <h1 className="font-editorial mt-1.5 text-3xl font-semibold tracking-tight text-[#171614] sm:text-4xl">
            Interactive Dependency Map
          </h1>
          <p className="mt-1.5 max-w-2xl text-sm text-[#6A645C]">
            Trace how roles, approval gates, tasks, and client projects connect
            in {workspace.name}. Click any node or select a finding to
            illuminate its chain.
          </p>
        </div>

        <div className="flex flex-wrap items-center gap-2">
          <Link
            href={buildWorkspaceHref("/intelligence")}
            className="inline-flex items-center rounded-full border border-[#DDD6C8] bg-white px-4 py-2 text-xs font-semibold text-[#171614] transition-colors hover:bg-[#F4F0E8]"
          >
            Bottleneck Intelligence
          </Link>
          <Link
            href={buildWorkspaceHref("/simulator")}
            className="inline-flex items-center rounded-full bg-[#171614] px-4 py-2 text-xs font-semibold text-[#FAF8F4] transition-colors hover:bg-[#2F2D29]"
          >
            What-If Simulator →
          </Link>
        </div>
      </section>

      <DependencyMapWorkspace
        key={workspace.slug}
        dataset={workspace}
        report={intelligence}
      />
    </div>
  );
}
