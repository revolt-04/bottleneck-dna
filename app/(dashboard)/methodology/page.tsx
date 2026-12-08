import type { Metadata } from "next";
import Link from "next/link";
import {
  BrandAuraBackdrop,
  BrandPaletteDots,
} from "@/components/ui/brand-aura";
import { ShieldCheckIcon } from "@/components/ui/icons";
import { DEMO_AGENCY_DATASET } from "@/lib/data/demo-agency";
import { RULE_THRESHOLDS } from "@/lib/engine/bottlenecks";
import { computeAgencyOverview } from "@/lib/engine/metrics";

export const metadata: Metadata = {
  title: "Rules & Formulas",
  description:
    "How BOTTLENECK DNA detects hidden agency bottlenecks using deterministic rules, transparent formulas, and blameless structural analysis.",
};

export default function MethodologyPage() {
  const snapshot = computeAgencyOverview(DEMO_AGENCY_DATASET);

  return (
    <div className="space-y-8">
      <section className="flex flex-col gap-3 sm:flex-row sm:items-end sm:justify-between">
        <div>
          <div className="flex items-center gap-2">
            <span className="font-mono text-[11px] font-semibold uppercase tracking-[0.12em] text-[#7A7368]">
              Transparent Methodology
            </span>
            <BrandPaletteDots variant="radiance" />
          </div>
          <h1 className="font-editorial mt-1.5 text-3xl font-semibold tracking-tight text-[#171614] sm:text-4xl">
            Deterministic Rules &amp; Formulas
          </h1>
          <p className="mt-1.5 max-w-2xl text-sm text-[#6A645C]">
            BOTTLENECK DNA never guesses with opaque scores or black-box AI
            percentages. Every metric and bottleneck flag comes from an explicit
            rule applied directly to your agency&apos;s project and task
            records.
          </p>
        </div>
        <Link
          href="/"
          className="inline-flex shrink-0 items-center rounded-full border border-[#DDD6C8] bg-white px-4 py-2 text-xs font-semibold text-[#171614] shadow-[0_1px_2px_rgba(23,22,20,0.03)] transition-colors hover:bg-[#F4F0E8]"
        >
          ← Back to Overview
        </Link>
      </section>

      {/* Blameless Commitment */}
      <section className="rounded-[24px] border border-[#D4E6DF] bg-[#F1F8F5] p-5">
        <div className="flex items-start gap-3">
          <ShieldCheckIcon className="mt-0.5 h-5 w-5 shrink-0 text-[#0E5E6F]" />
          <div className="space-y-1">
            <h2 className="font-editorial text-lg font-semibold text-[#103D33]">
              Blameless Structural Diagnostics
            </h2>
            <p className="text-sm leading-relaxed text-[#1E5649]">
              BOTTLENECK DNA never ranks, scores, or penalizes employees. When a
              founder holds 78% of approvals or a senior designer has 9
              downstream tasks waiting on them, the root cause is workflow
              routing and role concentration — not individual effort.
            </p>
          </div>
        </div>
      </section>

      {/* Detection Rules */}
      <section aria-labelledby="rules-heading" className="space-y-4">
        <h2
          id="rules-heading"
          className="font-editorial text-2xl font-semibold tracking-tight text-[#171614]"
        >
          Deterministic Detection Rules
        </h2>
        <div className="grid grid-cols-1 gap-4 lg:grid-cols-3">
          <article className="relative overflow-hidden rounded-[22px] border border-[#E6E0D5] bg-white p-5">
            <BrandAuraBackdrop variant="balance" opacity={0.14} className="h-28" />
            <div className="relative z-10">
              <div className="flex items-center justify-between">
                <span className="rounded-full bg-[#171614] px-2.5 py-0.5 font-mono text-[11px] font-semibold text-[#FAF8F4]">
                  R-01
                </span>
                <BrandPaletteDots variant="balance" />
              </div>
              <h3 className="font-editorial mt-3.5 text-xl font-semibold text-[#171614]">
                Founder Approval Concentration
              </h3>
              <p className="mt-2 text-sm leading-relaxed text-[#5E584F]">
                Triggers when leadership holds at least{" "}
                <strong className="font-semibold text-[#171614]">
                  {RULE_THRESHOLDS.founderApprovalSharePct}%
                </strong>{" "}
                of all approval-gated tasks and at least{" "}
                <strong className="font-semibold text-[#171614]">
                  {RULE_THRESHOLDS.founderRoutineMinimumCount}
                </strong>{" "}
                of those are routine deliverables eligible for PM review.
              </p>
            </div>
          </article>

          <article className="relative overflow-hidden rounded-[22px] border border-[#E6E0D5] bg-white p-5">
            <BrandAuraBackdrop variant="flow" opacity={0.14} className="h-28" />
            <div className="relative z-10">
              <div className="flex items-center justify-between">
                <span className="rounded-full bg-[#171614] px-2.5 py-0.5 font-mono text-[11px] font-semibold text-[#FAF8F4]">
                  R-02
                </span>
                <BrandPaletteDots variant="flow" />
              </div>
              <h3 className="font-editorial mt-3.5 text-xl font-semibold text-[#171614]">
                Single-Role Dependency Hub
              </h3>
              <p className="mt-2 text-sm leading-relaxed text-[#5E584F]">
                Triggers when one specialist role is the direct upstream
                dependency for at least{" "}
                <strong className="font-semibold text-[#171614]">
                  {RULE_THRESHOLDS.dependencyHubMinDownstreamTasks}
                </strong>{" "}
                downstream tasks spanning at least{" "}
                <strong className="font-semibold text-[#171614]">
                  {RULE_THRESHOLDS.dependencyHubMinProjects}
                </strong>{" "}
                concurrent projects.
              </p>
            </div>
          </article>

          <article className="relative overflow-hidden rounded-[22px] border border-[#E6E0D5] bg-white p-5">
            <BrandAuraBackdrop variant="shift" opacity={0.14} className="h-28" />
            <div className="relative z-10">
              <div className="flex items-center justify-between">
                <span className="rounded-full bg-[#171614] px-2.5 py-0.5 font-mono text-[11px] font-semibold text-[#FAF8F4]">
                  R-03
                </span>
                <BrandPaletteDots variant="shift" />
              </div>
              <h3 className="font-editorial mt-3.5 text-xl font-semibold text-[#171614]">
                Cross-Project Handoff Stall
              </h3>
              <p className="mt-2 text-sm leading-relaxed text-[#5E584F]">
                Triggers when a downstream delivery role has at least{" "}
                <strong className="font-semibold text-[#171614]">
                  {RULE_THRESHOLDS.downstreamQueueMinBlockedTasks}
                </strong>{" "}
                blocked tasks across{" "}
                <strong className="font-semibold text-[#171614]">
                  {RULE_THRESHOLDS.downstreamQueueMinProjects}+
                </strong>{" "}
                projects waiting on upstream handoffs.
              </p>
            </div>
          </article>
        </div>
      </section>

      {/* Formula Reference Table */}
      <section aria-labelledby="formula-ref-heading" className="space-y-4">
        <h2
          id="formula-ref-heading"
          className="font-editorial text-2xl font-semibold tracking-tight text-[#171614]"
        >
          Overview KPI Formula Reference
        </h2>
        <div className="overflow-hidden rounded-[24px] border border-[#E6E0D5] bg-white p-3 sm:p-4">
          <div className="overflow-x-auto">
            <table className="min-w-full border-separate border-spacing-y-1 text-left text-sm">
              <thead>
                <tr className="bg-[#F6F2EA] text-xs font-semibold text-[#6A645C]">
                  <th scope="col" className="rounded-l-xl px-4 py-3">
                    Metric
                  </th>
                  <th scope="col" className="px-4 py-3">
                    Exact Formula
                  </th>
                  <th scope="col" className="rounded-r-xl px-4 py-3">
                    Current Demo Result
                  </th>
                </tr>
              </thead>
              <tbody className="divide-y divide-[#F2EDE3]">
                {snapshot.metrics.map((metric) => (
                  <tr key={metric.id}>
                    <td className="whitespace-nowrap px-4 py-3.5 font-semibold text-[#171614]">
                      {metric.label}
                    </td>
                    <td className="px-4 py-3.5 font-mono text-xs text-[#2C2925]">
                      {metric.formula}
                    </td>
                    <td className="px-4 py-3.5 text-xs text-[#5E584F]">
                      <span className="font-semibold text-[#0E5E6F] tabular-nums">
                        {metric.formattedValue}
                      </span>{" "}
                      — {metric.calculationBreakdown}
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        </div>
      </section>
    </div>
  );
}
