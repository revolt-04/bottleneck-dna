"use client";

import Link from "next/link";
import { WhatIfSimulator } from "@/components/intelligence/what-if-simulator";
import { BrandPaletteDots } from "@/components/ui/brand-aura";
import { useWorkspace } from "@/components/workspace/workspace-provider";

export default function SimulatorPage() {
  const { workspace, buildWorkspaceHref } = useWorkspace();

  return (
    <div className="space-y-7">
      <section className="flex flex-col gap-3 sm:flex-row sm:items-end sm:justify-between">
        <div>
          <div className="flex items-center gap-2">
            <span className="font-mono text-[11px] font-semibold uppercase tracking-[0.12em] text-[#7A7368]">
              {workspace.name} · {workspace.scenarioTag} · {workspace.dataLabel}
            </span>
            <BrandPaletteDots variant="shift" />
          </div>
          <h1 className="font-editorial mt-1.5 text-3xl font-semibold tracking-tight text-[#171614] sm:text-4xl">
            What-If Simulator
          </h1>
          <p className="mt-1.5 max-w-2xl text-sm text-[#6A645C]">
            Test structural workflow changes on {workspace.name} before rolling
            them out. Baseline data is preserved and newly emerging bottlenecks
            are flagged automatically.
          </p>
        </div>

        <Link
          href={buildWorkspaceHref("/intelligence")}
          className="inline-flex shrink-0 items-center rounded-full border border-[#DDD6C8] bg-white px-4 py-2 text-xs font-semibold text-[#171614] transition-colors hover:bg-[#F4F0E8]"
        >
          ← View Bottleneck Intelligence
        </Link>
      </section>

      <WhatIfSimulator key={workspace.slug} dataset={workspace} />
    </div>
  );
}
