"use client";

import Link from "next/link";
import { BottleneckCard } from "@/components/dashboard/bottleneck-card";
import { MetricCard } from "@/components/dashboard/metric-card";
import { ProjectImpactTable } from "@/components/dashboard/project-impact-table";
import {
  BrandAuraBackdrop,
  BrandPaletteDots,
} from "@/components/ui/brand-aura";
import { BrandDnaIcon, ShieldCheckIcon } from "@/components/ui/icons";
import { useWorkspace } from "@/components/workspace/workspace-provider";
import { defaultWorkspace } from "@/lib/data/workspaces";
import {
  ASSUMED_BLENDED_RATE_INR,
  estimateExposureInr,
  formatInr,
} from "@/lib/format";

export default function OverviewPage() {
  const { workspace, overview, intelligence, buildWorkspaceHref } =
    useWorkspace();

  const founderShareMetric = overview.metrics.find(
    (metric) => metric.id === "founder-approval-share"
  );
  const isNonDefaultWorkspace = workspace.slug !== defaultWorkspace.slug;
  const hasNoCriticalBottlenecks = intelligence.severityBreakdown.critical === 0;

  return (
    <div className="space-y-9">
      {/* Conditional Scenario Guidance Banner (only for non-default workspaces) */}
      {isNonDefaultWorkspace ? (
        <div
          role="note"
          className="rounded-2xl border border-[#DFD8CA] bg-[#F4F0E8] px-4 py-3.5 text-xs text-[#2E2B27]"
        >
          <div className="flex flex-wrap items-center gap-2">
            <span
              className="h-2 w-2 rounded-full"
              style={{ backgroundColor: workspace.accentColor }}
              aria-hidden="true"
            />
            <span className="font-mono text-[11px] font-semibold uppercase tracking-[0.12em] text-[#171614]">
              Viewing scenario: {workspace.scenarioTag}
            </span>
          </div>
          <p className="mt-1.5 leading-relaxed text-[#4C463E]">
            <strong className="font-semibold text-[#171614]">
              What should I look for?{" "}
            </strong>
            {workspace.scenarioGuidance}
          </p>
        </div>
      ) : null}

      {/* Editorial Page Header */}
      <section aria-labelledby="overview-heading" className="space-y-5">
        <div>
          <h1
            id="overview-heading"
            className="font-editorial text-3xl font-semibold tracking-tight text-[#171614] sm:text-4xl"
          >
            Workflow Overview
          </h1>
          <p className="mt-1.5 text-sm text-[#6A645C] sm:text-base">
            {workspace.name}, {workspace.city} ({workspace.headcount} people) —
            bottlenecks, blocked hours, and transparent formulas in one place.
          </p>
        </div>

        {/* Hero Showcase Grid */}
        <div className="grid grid-cols-1 gap-4 lg:grid-cols-12">
          <div className="relative flex flex-col justify-between overflow-hidden rounded-[26px] border border-[#E4DEC9] bg-[#F7F1E2] p-6 shadow-[0_2px_10px_rgba(23,22,20,0.04)] sm:p-7 lg:col-span-8">
            <BrandAuraBackdrop variant="radiance" opacity={0.42} />
            <BrandAuraBackdrop variant="flow" opacity={0.18} />

            <div className="relative z-10 flex flex-wrap items-center justify-between gap-3">
              <div className="flex items-center gap-2">
                <span className="flex h-7 w-7 items-center justify-center rounded-full bg-[#171614] text-[#FAF8F4]">
                  <BrandDnaIcon className="h-3.5 w-3.5" />
                </span>
                <span className="flex h-7 w-7 items-center justify-center rounded-full bg-[#171614] text-[#FAF8F4]">
                  <ShieldCheckIcon className="h-3.5 w-3.5" />
                </span>
                <span className="ml-1 text-xs font-semibold text-[#171614]">
                  {workspace.scenarioTag} · {workspace.dataLabel}
                </span>
              </div>

              <div className="flex items-center gap-2">
                <span className="font-mono text-[10px] font-semibold uppercase tracking-[0.14em] text-[#4C463E]">
                  {workspace.name}
                </span>
                <BrandPaletteDots variant="flow" />
              </div>
            </div>

            <div className="relative z-10 mt-8 max-w-xl">
              <h2 className="font-editorial text-3xl leading-[1.08] font-semibold text-[#171614] sm:text-4xl">
                {hasNoCriticalBottlenecks ? (
                  <>
                    Healthy workflow{" "}
                    <span className="italic font-normal">baseline</span>
                  </>
                ) : (
                  <>
                    Explore your{" "}
                    <span className="italic font-normal">bottlenecks</span>
                  </>
                )}
              </h2>
              <p className="mt-2.5 text-sm leading-relaxed text-[#3C3730]">
                {hasNoCriticalBottlenecks
                  ? `No critical bottlenecks detected across ${intelligence.impact.totalProjects} projects in ${workspace.name}. All deterministic rules ran with healthy thresholds.`
                  : `${intelligence.findings.length} structural findings detected across ${intelligence.impact.affectedProjects} of ${intelligence.impact.totalProjects} active projects — computed strictly from deterministic rules.`}
              </p>
            </div>

            <div className="relative z-10 mt-6 flex flex-wrap items-center gap-2.5">
              <Link
                href={buildWorkspaceHref("/intelligence")}
                className="inline-flex items-center rounded-full bg-[#171614] px-4 py-2 text-xs font-semibold text-[#FAF8F4] transition-colors hover:bg-[#2F2D29]"
              >
                Open Bottleneck Intelligence
              </Link>
              <Link
                href={buildWorkspaceHref("/simulator")}
                className="inline-flex items-center rounded-full border border-[#171614]/20 bg-white/75 px-4 py-2 text-xs font-semibold text-[#171614] backdrop-blur-xs transition-colors hover:bg-white"
              >
                Test in What-If Simulator
              </Link>
              <Link
                href={buildWorkspaceHref("/data")}
                className="inline-flex items-center rounded-full border border-[#171614]/20 bg-white/60 px-4 py-2 text-xs font-semibold text-[#171614] transition-colors hover:bg-white"
              >
                Audit {workspace.tasks.length} tasks
              </Link>
            </div>
          </div>

          {/* Right-hand Editorial Snapshot Card */}
          <aside className="relative flex flex-col justify-between overflow-hidden rounded-[26px] border border-[#E6E0D5] bg-white p-6 shadow-[0_1px_3px_rgba(23,22,20,0.03)] lg:col-span-4">
            <BrandAuraBackdrop variant="echo" opacity={0.14} className="h-32" />

            <div className="relative z-10">
              <div className="flex items-center justify-between gap-2">
                <span className="font-mono text-[10px] font-semibold uppercase tracking-[0.14em] text-[#7A7368]">
                  {intelligence.impact.hasOverlappingIntervals
                    ? "MERGED ELAPSED"
                    : "PRIMARY SIGNAL"}
                </span>
                <BrandPaletteDots variant="balance" />
              </div>

              <p className="font-editorial mt-4 text-4xl font-semibold text-[#171614] tabular-nums">
                {intelligence.impact.totalBlockedHours}h
              </p>
              <p className="mt-1 text-xs font-medium text-[#5E584F]">
                {intelligence.impact.hasOverlappingIntervals
                  ? `Merged elapsed (${intelligence.impact.naiveBlockedHours}h naive sum) across ${intelligence.impact.totalBlockedTasks} stalled tasks`
                  : `Unique blocked hours across ${intelligence.impact.totalBlockedTasks} stalled tasks`}
              </p>

              <div className="mt-5 space-y-2.5 border-t border-[#EFEAE0] pt-4 text-xs">
                <div className="flex items-center justify-between">
                  <span className="text-[#6A645C]">Top approver share</span>
                  <span className="font-mono font-semibold text-[#171614] tabular-nums">
                    {intelligence.approverShares[0]
                      ? `${intelligence.approverShares[0].sharePct}%`
                      : founderShareMetric?.formattedValue ?? "—"}
                  </span>
                </div>
                <div className="flex items-center justify-between">
                  <span className="text-[#6A645C]">Critical findings</span>
                  <span className="font-mono font-semibold text-[#171614] tabular-nums">
                    {intelligence.severityBreakdown.critical}
                  </span>
                </div>
                <div className="flex items-center justify-between">
                  <span className="text-[#6A645C]">Est. exposure (assumed ₹{ASSUMED_BLENDED_RATE_INR}/h)</span>
                  <span className="font-mono font-semibold text-[#171614] tabular-nums">
                    {formatInr(
                      estimateExposureInr(intelligence.impact.totalBlockedHours)
                    )}
                  </span>
                </div>
                <div className="flex items-center justify-between">
                  <span className="text-[#6A645C]">Capacity exposure</span>
                  <span className="font-mono font-semibold text-[#171614] tabular-nums">
                    {intelligence.impact.capacityExposurePct}%
                  </span>
                </div>
              </div>
            </div>

            <p className="relative z-10 mt-5 rounded-xl bg-[#F7F4EE] px-3 py-2 font-mono text-[11px] text-[#5E584F]">
              {workspace.headcount}-person studio ·{" "}
              <strong className="text-[#171614]">{workspace.dataLabel}</strong>.
            </p>
          </aside>
        </div>
      </section>

      {/* Positive Control State (Dataset 5: Healthy Control) */}
      {hasNoCriticalBottlenecks ? (
        <section className="rounded-[24px] border border-[#C2DFD5] bg-[#EDF7F3] p-6">
          <div className="flex items-start gap-3">
            <ShieldCheckIcon className="mt-0.5 h-5 w-5 shrink-0 text-[#115E4D]" />
            <div className="space-y-2">
              <h2 className="font-editorial text-2xl font-semibold text-[#103D33]">
                No critical bottlenecks detected in this workspace
              </h2>
              <p className="text-sm text-[#1E5649]">
                Every deterministic detection rule ran on{" "}
                <strong>{workspace.name}</strong> and found healthy structural
                distribution:
              </p>
              <ul className="grid grid-cols-1 gap-2.5 pt-2 sm:grid-cols-2 lg:grid-cols-3">
                {intelligence.rulesEvaluated.map((rule) => (
                  <li
                    key={rule.ruleId}
                    className="rounded-xl border border-[#C2DFD5] bg-white/85 px-3.5 py-2.5 text-xs text-[#144B3F]"
                  >
                    <p className="font-mono text-[10px] font-semibold text-[#0E5E6F]">
                      {rule.ruleId} · {rule.ruleName}
                    </p>
                    <p className="mt-1">{rule.reason}</p>
                  </li>
                ))}
              </ul>
            </div>
          </div>
        </section>
      ) : null}

      {/* Metric Cards Grid */}
      <section aria-labelledby="metrics-heading" className="space-y-4">
        <div className="flex flex-wrap items-baseline justify-between gap-2">
          <div>
            <h2
              id="metrics-heading"
              className="font-editorial text-2xl font-semibold tracking-tight text-[#171614]"
            >
              Impact Metrics &amp; Formulas
            </h2>
            <p className="mt-0.5 text-xs text-[#6A645C]">
              Every metric exposes its exact formula and expandable live
              calculation.
            </p>
          </div>
          <span className="font-mono text-[11px] font-semibold uppercase tracking-[0.12em] text-[#7A7368]">
            01 — 0{overview.metrics.length} · DETERMINISTIC
          </span>
        </div>

        <div className="grid grid-cols-1 gap-4 md:grid-cols-2 xl:grid-cols-3">
          {overview.metrics.map((metric, index) => (
            <MetricCard key={`${workspace.slug}-${metric.id}`} metric={metric} index={index} />
          ))}
        </div>
      </section>

      {/* Detected Structural Bottlenecks */}
      {overview.bottlenecks.length > 0 ? (
        <section
          id="bottlenecks"
          aria-labelledby="bottlenecks-heading"
          className="space-y-4 scroll-mt-24"
        >
          <div className="flex flex-wrap items-baseline justify-between gap-2">
            <div>
              <h2
                id="bottlenecks-heading"
                className="font-editorial text-2xl font-semibold tracking-tight text-[#171614]"
              >
                Headline Structural Bottlenecks
              </h2>
              <p className="mt-0.5 text-xs text-[#6A645C]">
                See all {intelligence.findings.length} detailed findings on{" "}
                <Link
                  href={buildWorkspaceHref("/intelligence")}
                  className="font-semibold text-[#171614] underline underline-offset-4"
                >
                  Bottleneck Intelligence
                </Link>
                .
              </p>
            </div>
            <span className="inline-flex items-center gap-1.5 text-xs font-medium text-[#0E5E6F]">
              <ShieldCheckIcon className="h-4 w-4" />
              Structure only · zero employee scoring
            </span>
          </div>

          <div className="space-y-4">
            {overview.bottlenecks.map((bottleneck) => (
              <BottleneckCard key={bottleneck.id} bottleneck={bottleneck} />
            ))}
          </div>
        </section>
      ) : null}

      {/* Project Delay Impact Table */}
      <section
        id="projects"
        aria-labelledby="projects-heading"
        className="space-y-4 scroll-mt-24"
      >
        <div>
          <h2
            id="projects-heading"
            className="font-editorial text-2xl font-semibold tracking-tight text-[#171614]"
          >
            Project Performance &amp; Delay Impact
          </h2>
          <p className="mt-0.5 text-xs text-[#6A645C]">
            Active project breakdown for {workspace.name}.
          </p>
        </div>

        <ProjectImpactTable rows={overview.projectImpacts} />
      </section>
    </div>
  );
}
