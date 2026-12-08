import Link from "next/link";
import { BottleneckCard } from "@/components/dashboard/bottleneck-card";
import { MetricCard } from "@/components/dashboard/metric-card";
import { ProjectImpactTable } from "@/components/dashboard/project-impact-table";
import {
  BrandAuraBackdrop,
  BrandPaletteDots,
} from "@/components/ui/brand-aura";
import { BrandDnaIcon, ShieldCheckIcon } from "@/components/ui/icons";
import { DEMO_AGENCY_DATASET } from "@/lib/data/demo-agency";
import { computeAgencyOverview } from "@/lib/engine/metrics";

export default function OverviewPage() {
  const snapshot = computeAgencyOverview(DEMO_AGENCY_DATASET);
  const founderShareMetric = snapshot.metrics.find(
    (metric) => metric.id === "founder-approval-share"
  );

  const structuredData = {
    "@context": "https://schema.org",
    "@type": "SoftwareApplication",
    name: "BOTTLENECK DNA",
    applicationCategory: "BusinessApplication",
    operatingSystem: "Web",
    description:
      "Deterministic workflow bottleneck diagnostics for small creative and marketing agencies (5–50 people) with visible formulas and blameless structural analysis.",
  };

  return (
    <div className="space-y-9">
      <script
        type="application/ld+json"
        dangerouslySetInnerHTML={{ __html: JSON.stringify(structuredData) }}
      />

      {/* Editorial Page Header (Image 2 style) */}
      <section aria-labelledby="overview-heading" className="space-y-5">
        <div>
          <h1
            id="overview-heading"
            className="font-editorial text-3xl font-semibold tracking-tight text-[#171614] sm:text-4xl"
          >
            Workflow Overview
          </h1>
          <p className="mt-1.5 text-sm text-[#6A645C] sm:text-base">
            Your agency&apos;s bottlenecks, blocked hours, and transparent
            formulas — all in one place.
          </p>
        </div>

        {/* Hero Showcase Grid: Image 2 Hero Banner + Image 1 Chromatic Aura */}
        <div className="grid grid-cols-1 gap-4 lg:grid-cols-12">
          {/* Luminous Brand Aura Hero Card */}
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
                  Diagnostics · {snapshot.dataset.dataLabel}
                </span>
              </div>

              <div className="flex items-center gap-2">
                <span className="font-mono text-[10px] font-semibold uppercase tracking-[0.14em] text-[#4C463E]">
                  {snapshot.dataset.agencyName}
                </span>
                <BrandPaletteDots variant="flow" />
              </div>
            </div>

            <div className="relative z-10 mt-8 max-w-xl">
              <h2 className="font-editorial text-3xl leading-[1.08] font-semibold text-[#171614] sm:text-4xl">
                Explore your{" "}
                <span className="italic font-normal">bottlenecks</span>
              </h2>
              <p className="mt-2.5 text-sm leading-relaxed text-[#3C3730]">
                {snapshot.bottlenecks.length} structural bottlenecks detected
                across {snapshot.summary.affectedProjects} of{" "}
                {snapshot.summary.totalProjects} active projects — computed
                strictly from deterministic rules, never AI guessing.
              </p>
            </div>

            <div className="relative z-10 mt-6 flex flex-wrap items-center gap-2.5">
              <Link
                href="/data"
                className="inline-flex items-center rounded-full bg-[#171614] px-4 py-2 text-xs font-semibold text-[#FAF8F4] transition-colors hover:bg-[#2F2D29]"
              >
                Audit {snapshot.summary.totalTasks} source tasks
              </Link>
              <Link
                href="/methodology"
                className="inline-flex items-center rounded-full border border-[#171614]/20 bg-white/75 px-4 py-2 text-xs font-semibold text-[#171614] backdrop-blur-xs transition-colors hover:bg-white"
              >
                View rules &amp; formulas
              </Link>
            </div>
          </div>

          {/* Right-hand Editorial Snapshot Card (mirrors Image 2's adjacent KPI card) */}
          <aside className="relative flex flex-col justify-between overflow-hidden rounded-[26px] border border-[#E6E0D5] bg-white p-6 shadow-[0_1px_3px_rgba(23,22,20,0.03)] lg:col-span-4">
            <BrandAuraBackdrop variant="echo" opacity={0.14} className="h-32" />

            <div className="relative z-10">
              <div className="flex items-center justify-between gap-2">
                <span className="font-mono text-[10px] font-semibold uppercase tracking-[0.14em] text-[#7A7368]">
                  PRIMARY SIGNAL
                </span>
                <BrandPaletteDots variant="balance" />
              </div>

              <p className="font-editorial mt-4 text-4xl font-semibold text-[#171614] tabular-nums">
                {snapshot.summary.totalBlockedHours}h
              </p>
              <p className="mt-1 text-xs font-medium text-[#5E584F]">
                Total blocked hours across{" "}
                {snapshot.summary.blockedOrWaitingTasks} stalled tasks
              </p>

              <div className="mt-5 space-y-2.5 border-t border-[#EFEAE0] pt-4 text-xs">
                <div className="flex items-center justify-between">
                  <span className="text-[#6A645C]">Founder approval share</span>
                  <span className="font-mono font-semibold text-[#171614] tabular-nums">
                    {founderShareMetric?.formattedValue ?? "—"}
                  </span>
                </div>
                <div className="flex items-center justify-between">
                  <span className="text-[#6A645C]">Routine founder tasks</span>
                  <span className="font-mono font-semibold text-[#171614] tabular-nums">
                    {snapshot.summary.founderRoutineApprovals} tasks
                  </span>
                </div>
                <div className="flex items-center justify-between">
                  <span className="text-[#6A645C]">Healthy baseline</span>
                  <span className="font-medium text-[#115E4D]">
                    Kestrel Coffee (0h)
                  </span>
                </div>
              </div>
            </div>

            <p className="relative z-10 mt-5 rounded-xl bg-[#F7F4EE] px-3 py-2 font-mono text-[11px] text-[#5E584F]">
              Zero sign-up · Fictional 14-person studio labeled{" "}
              <strong className="text-[#171614]">Demo data</strong>.
            </p>
          </aside>
        </div>
      </section>

      {/* Metric Cards Grid (Image 1 01–06 Archive Cards + Formulas) */}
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
            01 — 0{snapshot.metrics.length} · DETERMINISTIC
          </span>
        </div>

        <div className="grid grid-cols-1 gap-4 md:grid-cols-2 xl:grid-cols-3">
          {snapshot.metrics.map((metric, index) => (
            <MetricCard key={metric.id} metric={metric} index={index} />
          ))}
        </div>
      </section>

      {/* Detected Structural Bottlenecks */}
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
              Detected Structural Bottlenecks
            </h2>
            <p className="mt-0.5 text-xs text-[#6A645C]">
              Triggered by transparent rule thresholds — ranked by total blocked
              hours.
            </p>
          </div>
          <span className="inline-flex items-center gap-1.5 text-xs font-medium text-[#0E5E6F]">
            <ShieldCheckIcon className="h-4 w-4" />
            Structure only · zero employee scoring
          </span>
        </div>

        <div className="space-y-4">
          {snapshot.bottlenecks.map((bottleneck) => (
            <BottleneckCard key={bottleneck.id} bottleneck={bottleneck} />
          ))}
        </div>
      </section>

      {/* Project Delay Impact Table (Image 2 clean table aesthetic) */}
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
            Compare stalled client work against the healthy baseline (Kestrel
            Coffee), where routine approvals are delegated to Project Managers.
          </p>
        </div>

        <ProjectImpactTable rows={snapshot.projectImpacts} />
      </section>
    </div>
  );
}
