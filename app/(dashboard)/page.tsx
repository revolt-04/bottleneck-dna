"use client";

import Link from "next/link";
import { useSyncExternalStore } from "react";
import { BottleneckCard } from "@/components/dashboard/bottleneck-card";
import { MetricCard } from "@/components/dashboard/metric-card";
import { ProjectImpactTable } from "@/components/dashboard/project-impact-table";
import {
  BrandAuraBackdrop,
  BrandPaletteDots,
} from "@/components/ui/brand-aura";
import { BrandDnaIcon, ShieldCheckIcon } from "@/components/ui/icons";
import { InfoHint } from "@/components/ui/info-hint";
import { useWorkspace } from "@/components/workspace/workspace-provider";
import { defaultWorkspace } from "@/lib/data/workspaces";
import {
  ASSUMED_BLENDED_RATE_INR,
  estimateExposureInr,
  formatInr,
} from "@/lib/format";

const GUIDE_STORAGE_KEY = "bottleneck_dna_hide_quickstart_v1";
const GUIDE_STORAGE_EVENT = "bottleneck-dna-quickstart-toggled";

function subscribeGuideState(callback: () => void): () => void {
  window.addEventListener("storage", callback);
  window.addEventListener(GUIDE_STORAGE_EVENT, callback);
  return () => {
    window.removeEventListener("storage", callback);
    window.removeEventListener(GUIDE_STORAGE_EVENT, callback);
  };
}

function getClientGuideHidden(): boolean {
  try {
    return window.localStorage.getItem(GUIDE_STORAGE_KEY) === "1";
  } catch {
    return false;
  }
}

function getServerGuideHidden(): boolean {
  return false;
}

export default function OverviewPage() {
  const { workspace, overview, intelligence, buildWorkspaceHref } =
    useWorkspace();

  const guideHidden = useSyncExternalStore(
    subscribeGuideState,
    getClientGuideHidden,
    getServerGuideHidden
  );

  const toggleGuide = (hide: boolean) => {
    try {
      window.localStorage.setItem(GUIDE_STORAGE_KEY, hide ? "1" : "0");
      window.dispatchEvent(new Event(GUIDE_STORAGE_EVENT));
    } catch {
      // Ignore storage errors
    }
  };

  const founderShareMetric = overview.metrics.find(
    (metric) => metric.id === "founder-approval-share"
  );
  const isNonDefaultWorkspace = workspace.slug !== defaultWorkspace.slug;
  const hasNoCriticalBottlenecks = intelligence.severityBreakdown.critical === 0;
  const topFinding = intelligence.findings[0] ?? null;

  return (
    <div className="space-y-7">
      {/* Conditional Scenario Guidance Banner (only for non-default workspaces) */}
      {isNonDefaultWorkspace ? (
        <div
          role="note"
          className="rounded-2xl border border-[#DFD8CA] bg-[#F4F0E8] px-4 py-3 text-xs text-[#2E2B27]"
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
          <p className="mt-1 leading-relaxed text-[#4C463E]">
            <strong className="font-semibold text-[#171614]">
              What should I look for?{" "}
            </strong>
            {workspace.scenarioGuidance}
          </p>
        </div>
      ) : null}

      {/* Compact Hero Showcase Grid */}
      <section aria-labelledby="overview-heading" className="space-y-4">
        <div className="flex flex-wrap items-baseline justify-between gap-2">
          <div>
            <h1
              id="overview-heading"
              className="font-editorial text-3xl font-semibold tracking-tight text-[#171614]"
            >
              Workflow Overview
            </h1>
            <p className="mt-0.5 text-xs text-[#6A645C]">
              {workspace.name}, {workspace.city} · {workspace.headcount} people
              · {workspace.projects.length} projects · {workspace.tasks.length}{" "}
              tasks
            </p>
          </div>
          <div className="flex items-center gap-3">
            {guideHidden ? (
              <button
                type="button"
                onClick={() => toggleGuide(false)}
                className="text-xs font-medium text-[#6A645C] underline underline-offset-4 hover:text-[#171614]"
              >
                Show quick guide
              </button>
            ) : null}
            <Link
              href={buildWorkspaceHref("/methodology")}
              className="text-xs font-semibold text-[#0E5E6F] underline underline-offset-4 hover:text-[#171614]"
            >
              Rules &amp; formulas
            </Link>
          </div>
        </div>

        <div className="grid grid-cols-1 gap-4 lg:grid-cols-12">
          <div className="relative flex flex-col justify-between overflow-hidden rounded-[24px] border border-[#E4DEC9] bg-[#F7F1E2] p-5 shadow-[0_2px_8px_rgba(23,22,20,0.04)] sm:p-6 lg:col-span-8">
            <BrandAuraBackdrop variant="radiance" opacity={0.4} />
            <BrandAuraBackdrop variant="flow" opacity={0.16} />

            <div className="relative z-10 flex flex-wrap items-center justify-between gap-2">
              <div className="flex items-center gap-2">
                <span className="flex h-6 w-6 items-center justify-center rounded-full bg-[#171614] text-[#FAF8F4]">
                  <BrandDnaIcon className="h-3.5 w-3.5" />
                </span>
                <span className="text-xs font-semibold text-[#171614]">
                  {workspace.scenarioTag}
                </span>
              </div>
              <BrandPaletteDots variant="flow" />
            </div>

            <div className="relative z-10 mt-5 max-w-xl">
              <h2 className="font-editorial text-2xl leading-tight font-semibold text-[#171614] sm:text-3xl">
                {hasNoCriticalBottlenecks ? (
                  <>
                    Healthy workflow{" "}
                    <span className="italic font-normal">baseline</span>
                  </>
                ) : (
                  <>
                    {intelligence.severityBreakdown.critical} critical
                    bottleneck
                    {intelligence.severityBreakdown.critical === 1 ? "" : "s"}{" "}
                    across {intelligence.impact.affectedProjects} of{" "}
                    {intelligence.impact.totalProjects} projects
                  </>
                )}
              </h2>
              <p className="mt-1.5 text-xs leading-relaxed text-[#3C3730]">
                {hasNoCriticalBottlenecks
                  ? `All deterministic rules ran on ${workspace.name} with zero critical structural risks.`
                  : `${intelligence.findings.length} total findings · ${intelligence.impact.totalBlockedTasks} stalled tasks · ${intelligence.impact.totalBlockedHours}h ${intelligence.impact.hasOverlappingIntervals ? "merged elapsed" : "unique blocked"}.`}
              </p>
              {!hasNoCriticalBottlenecks && topFinding ? (
                <p className="mt-2 inline-flex flex-wrap items-center gap-1.5 rounded-xl border border-[#DFD8CA] bg-white/75 px-3 py-1.5 text-xs text-[#2E2B27]">
                  <span className="font-semibold text-[#A52E18]">
                    Top slowdown:
                  </span>
                  <span>{topFinding.title}</span>
                </p>
              ) : null}
            </div>

            <div className="relative z-10 mt-5 flex flex-wrap items-center gap-2">
              <Link
                href={buildWorkspaceHref("/intelligence")}
                className="inline-flex items-center rounded-full bg-[#171614] px-4 py-1.5 text-xs font-semibold text-[#FAF8F4] transition-colors hover:bg-[#2F2D29]"
              >
                Inspect findings ({intelligence.findings.length})
              </Link>
              <Link
                href={buildWorkspaceHref("/simulator")}
                className="inline-flex items-center rounded-full border border-[#171614]/20 bg-white/80 px-4 py-1.5 text-xs font-semibold text-[#171614] transition-colors hover:bg-white"
              >
                What-If Simulator
              </Link>
              <Link
                href={buildWorkspaceHref("/dependency-map")}
                className="inline-flex items-center rounded-full border border-[#171614]/20 bg-white/60 px-4 py-1.5 text-xs font-semibold text-[#171614] transition-colors hover:bg-white"
              >
                Dependency Map
              </Link>
            </div>
          </div>

          {/* Right-hand Primary Signal Card */}
          <aside className="relative flex flex-col justify-between overflow-hidden rounded-[24px] border border-[#E6E0D5] bg-white p-5 shadow-[0_1px_3px_rgba(23,22,20,0.03)] lg:col-span-4">
            <BrandAuraBackdrop variant="echo" opacity={0.12} className="h-24" />

            <div className="relative z-10">
              <div className="flex items-center justify-between gap-2">
                <span className="inline-flex items-center gap-1.5 font-mono text-[10px] font-semibold uppercase tracking-[0.14em] text-[#7A7368]">
                  {intelligence.impact.hasOverlappingIntervals
                    ? "MERGED ELAPSED"
                    : "UNIQUE BLOCKED TIME"}
                  <InfoHint
                    align="left"
                    label="Explain blocked time"
                    text="Total hours work is stuck waiting for approvals or dependencies. Overlapping waits are merged so we never double-count time."
                  />
                </span>
                <BrandPaletteDots variant="balance" />
              </div>

              <div className="mt-3 flex items-baseline gap-2">
                <p className="font-editorial text-4xl font-semibold text-[#171614] tabular-nums">
                  {intelligence.impact.totalBlockedHours}h
                </p>
                {intelligence.impact.hasOverlappingIntervals ? (
                  <span className="font-mono text-xs text-[#A52E18] line-through">
                    {intelligence.impact.naiveBlockedHours}h naive
                  </span>
                ) : null}
              </div>

              <dl className="mt-4 space-y-2 border-t border-[#EFEAE0] pt-3 text-xs">
                <div className="flex items-center justify-between gap-2">
                  <dt className="inline-flex items-center gap-1.5 text-[#6A645C]">
                    Top approver share
                    <InfoHint
                      align="left"
                      label="Explain top approver share"
                      text="Percentage of all pending approvals waiting on a single person. Above 50% usually causes review queues."
                    />
                  </dt>
                  <dd className="font-mono font-semibold text-[#171614] tabular-nums">
                    {intelligence.approverShares[0]
                      ? `${intelligence.approverShares[0].sharePct}%`
                      : founderShareMetric?.formattedValue ?? "—"}
                  </dd>
                </div>
                <div className="flex items-center justify-between gap-2">
                  <dt className="inline-flex items-center gap-1.5 text-[#6A645C]">
                    Est. exposure (₹{ASSUMED_BLENDED_RATE_INR}/h)
                    <InfoHint
                      align="left"
                      label="Explain estimated exposure"
                      text="Estimated team cost of stalled hours using a standard ₹2,000/hr blended agency rate."
                    />
                  </dt>
                  <dd className="font-mono font-semibold text-[#171614] tabular-nums">
                    {formatInr(
                      estimateExposureInr(intelligence.impact.totalBlockedHours)
                    )}
                  </dd>
                </div>
                <div className="flex items-center justify-between gap-2">
                  <dt className="inline-flex items-center gap-1.5 text-[#6A645C]">
                    Capacity exposure
                    <InfoHint
                      align="left"
                      label="Explain capacity exposure"
                      text="Share of your team's weekly working hours currently tied up waiting on blockers instead of moving forward."
                    />
                  </dt>
                  <dd className="font-mono font-semibold text-[#171614] tabular-nums">
                    {intelligence.impact.capacityExposurePct}%
                  </dd>
                </div>
              </dl>
            </div>
          </aside>
        </div>

        {/* Dismissible 4-Step Quick-Start Journey */}
        {!guideHidden ? (
          <div className="rounded-[20px] border border-[#E6E0D5] bg-white px-4 py-3.5 shadow-[0_1px_2px_rgba(23,22,20,0.03)]">
            <div className="mb-2.5 flex items-center justify-between gap-2">
              <p className="text-xs font-semibold text-[#171614]">
                New here? Follow these 4 steps to clear bottlenecks fast
              </p>
              <button
                type="button"
                onClick={() => toggleGuide(true)}
                className="text-[11px] font-medium text-[#7A7368] hover:text-[#171614]"
              >
                Hide guide
              </button>
            </div>
            <div className="grid grid-cols-1 gap-2 sm:grid-cols-2 lg:grid-cols-4">
              <Link
                href={buildWorkspaceHref("/intelligence")}
                className="group rounded-xl border border-[#EFEAE0] bg-[#FAF8F4] px-3 py-2.5 transition-colors hover:border-[#171614] hover:bg-white"
              >
                <p className="font-mono text-[10px] font-semibold uppercase tracking-wider text-[#0E5E6F]">
                  Step 1 · Diagnose
                </p>
                <p className="mt-0.5 text-xs font-semibold text-[#171614] group-hover:underline">
                  See why work is stuck
                </p>
                <p className="mt-0.5 text-[11px] text-[#6A645C]">
                  Review ranked bottlenecks with exact task proof.
                </p>
              </Link>
              <Link
                href={buildWorkspaceHref("/dependency-map")}
                className="group rounded-xl border border-[#EFEAE0] bg-[#FAF8F4] px-3 py-2.5 transition-colors hover:border-[#171614] hover:bg-white"
              >
                <p className="font-mono text-[10px] font-semibold uppercase tracking-wider text-[#0E5E6F]">
                  Step 2 · Visualize
                </p>
                <p className="mt-0.5 text-xs font-semibold text-[#171614] group-hover:underline">
                  Trace who waits on whom
                </p>
                <p className="mt-0.5 text-[11px] text-[#6A645C]">
                  Click any person, approval, or task on the map.
                </p>
              </Link>
              <Link
                href={buildWorkspaceHref("/simulator")}
                className="group rounded-xl border border-[#EFEAE0] bg-[#FAF8F4] px-3 py-2.5 transition-colors hover:border-[#171614] hover:bg-white"
              >
                <p className="font-mono text-[10px] font-semibold uppercase tracking-wider text-[#0E5E6F]">
                  Step 3 · Test Safely
                </p>
                <p className="mt-0.5 text-xs font-semibold text-[#171614] group-hover:underline">
                  Simulate fixes in 1 click
                </p>
                <p className="mt-0.5 text-[11px] text-[#6A645C]">
                  See hours saved before changing real workflows.
                </p>
              </Link>
              <Link
                href={buildWorkspaceHref("/actions")}
                className="group rounded-xl border border-[#EFEAE0] bg-[#FAF8F4] px-3 py-2.5 transition-colors hover:border-[#171614] hover:bg-white"
              >
                <p className="font-mono text-[10px] font-semibold uppercase tracking-wider text-[#0E5E6F]">
                  Step 4 · Act
                </p>
                <p className="mt-0.5 text-xs font-semibold text-[#171614] group-hover:underline">
                  Track your action plan
                </p>
                <p className="mt-0.5 text-[11px] text-[#6A645C]">
                  Mark top interventions as Planned or Completed.
                </p>
              </Link>
            </div>
          </div>
        ) : null}
      </section>

      {/* Positive Control State (Dataset 5: Healthy Control) */}
      {hasNoCriticalBottlenecks ? (
        <section className="rounded-[20px] border border-[#C2DFD5] bg-[#EDF7F3] p-5">
          <div className="flex items-start gap-3">
            <ShieldCheckIcon className="mt-0.5 h-5 w-5 shrink-0 text-[#115E4D]" />
            <div className="space-y-2">
              <h2 className="font-editorial text-xl font-semibold text-[#103D33]">
                No critical bottlenecks detected in this workspace
              </h2>
              <ul className="grid grid-cols-1 gap-2 sm:grid-cols-2 lg:grid-cols-3">
                {intelligence.rulesEvaluated.map((rule) => (
                  <li
                    key={rule.ruleId}
                    className="rounded-xl border border-[#C2DFD5] bg-white/85 px-3 py-2 text-xs text-[#144B3F]"
                  >
                    <p className="font-mono text-[10px] font-semibold text-[#0E5E6F]">
                      {rule.ruleId} · {rule.ruleName}
                    </p>
                    <p className="mt-0.5">{rule.reason}</p>
                  </li>
                ))}
              </ul>
            </div>
          </div>
        </section>
      ) : null}

      {/* Compact Metric Cards Grid */}
      <section aria-labelledby="metrics-heading" className="space-y-3">
        <h2
          id="metrics-heading"
          className="font-editorial text-xl font-semibold tracking-tight text-[#171614]"
        >
          Key Metrics
        </h2>

        <div className="grid grid-cols-1 gap-3.5 md:grid-cols-2 xl:grid-cols-3">
          {overview.metrics.map((metric, index) => (
            <MetricCard
              key={`${workspace.slug}-${metric.id}`}
              metric={metric}
              index={index}
            />
          ))}
        </div>
      </section>

      {/* Headline Structural Bottlenecks */}
      {overview.bottlenecks.length > 0 ? (
        <section
          id="bottlenecks"
          aria-labelledby="bottlenecks-heading"
          className="space-y-3 scroll-mt-24"
        >
          <div className="flex flex-wrap items-baseline justify-between gap-2">
            <h2
              id="bottlenecks-heading"
              className="font-editorial text-xl font-semibold tracking-tight text-[#171614]"
            >
              Headline Bottlenecks
            </h2>
            <Link
              href={buildWorkspaceHref("/intelligence")}
              className="text-xs font-semibold text-[#0E5E6F] underline underline-offset-4 hover:text-[#171614]"
            >
              View all {intelligence.findings.length} findings →
            </Link>
          </div>

          <div className="space-y-3">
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
        className="space-y-3 scroll-mt-24"
      >
        <h2
          id="projects-heading"
          className="font-editorial text-xl font-semibold tracking-tight text-[#171614]"
        >
          Projects
        </h2>

        <ProjectImpactTable rows={overview.projectImpacts} />
      </section>
    </div>
  );
}
