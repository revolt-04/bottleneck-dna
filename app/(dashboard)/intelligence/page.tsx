"use client";

import Link from "next/link";
import { IntelligenceExplorer } from "@/components/intelligence/intelligence-explorer";
import { BrandPaletteDots } from "@/components/ui/brand-aura";
import { useWorkspace } from "@/components/workspace/workspace-provider";

export default function IntelligencePage() {
  const { workspace, intelligence, buildWorkspaceHref } = useWorkspace();

  return (
    <div className="space-y-7">
      <section className="flex flex-col gap-3 sm:flex-row sm:items-end sm:justify-between">
        <div>
          <div className="flex items-center gap-2">
            <span className="font-mono text-[11px] font-semibold uppercase tracking-[0.12em] text-[#7A7368]">
              {workspace.name} · {workspace.scenarioTag} · {workspace.dataLabel}
            </span>
            <BrandPaletteDots variant="flow" />
          </div>
          <h1 className="font-editorial mt-1.5 text-3xl font-semibold tracking-tight text-[#171614] sm:text-4xl">
            Bottleneck Intelligence
          </h1>
          <p className="mt-1.5 max-w-2xl text-sm text-[#6A645C]">
            Deterministic findings across five structural categories, backed by
            concrete task evidence and interval-merged impact math.
          </p>
        </div>

        <Link
          href={buildWorkspaceHref("/simulator")}
          className="inline-flex shrink-0 items-center rounded-full bg-[#171614] px-4 py-2 text-xs font-semibold text-[#FAF8F4] transition-colors hover:bg-[#2F2D29]"
        >
          Test changes in What-If Simulator →
        </Link>
      </section>

      <IntelligenceExplorer key={workspace.slug} report={intelligence} />
    </div>
  );
}
