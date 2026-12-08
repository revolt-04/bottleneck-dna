"use client";

import { useMemo, useState } from "react";
import {
  BrandAuraBackdrop,
  BrandPaletteDots,
  type BrandAuraVariant,
} from "@/components/ui/brand-aura";
import { ChevronDownIcon, ShieldCheckIcon } from "@/components/ui/icons";
import {
  ASSUMED_BLENDED_RATE_INR,
  estimateExposureInr,
  formatInr,
} from "@/lib/format";
import type {
  DetectionCategory,
  FindingSeverity,
  IntelligenceFinding,
  IntelligenceReport,
} from "@/lib/intelligence/types";

const CATEGORY_LABELS: Record<DetectionCategory, string> = {
  approval_concentration: "Approval Concentration",
  dependency_concentration: "Dependency Concentration",
  long_waiting_times: "Long Waiting Times",
  repeated_blocking: "Repeated Blocking",
  single_point_of_failure: "Single Points of Failure",
};

const CATEGORY_AURA: Record<DetectionCategory, BrandAuraVariant> = {
  approval_concentration: "balance",
  dependency_concentration: "flow",
  long_waiting_times: "echo",
  repeated_blocking: "shift",
  single_point_of_failure: "radiance",
};

const SEVERITY_STYLES: Record<
  FindingSeverity,
  { badge: string; dot: string; label: string }
> = {
  critical: {
    badge: "border-[#F1C9C0] bg-[#FDF1EE] text-[#A52E18]",
    dot: "bg-[#DF4B26]",
    label: "Critical",
  },
  high: {
    badge: "border-[#E9D7B0] bg-[#FDF6E7] text-[#855A10]",
    dot: "bg-[#DF8B17]",
    label: "High",
  },
  medium: {
    badge: "border-[#C7D7F5] bg-[#EFF4FD] text-[#1B4FD8]",
    dot: "bg-[#1B4FD8]",
    label: "Medium",
  },
  low: {
    badge: "border-[#C2DFD5] bg-[#EDF7F3] text-[#115E4D]",
    dot: "bg-[#1B8A72]",
    label: "Low",
  },
};

function FindingDetailCard({ finding }: { finding: IntelligenceFinding }) {
  const [showRule, setShowRule] = useState(false);
  const [showRec, setShowRec] = useState(true);
  const sevStyle = SEVERITY_STYLES[finding.severity];
  const aura = CATEGORY_AURA[finding.type];

  return (
    <article className="relative overflow-hidden rounded-[24px] border border-[#E6E0D5] bg-white p-5 shadow-[0_1px_3px_rgba(23,22,20,0.03)] sm:p-6">
      <BrandAuraBackdrop variant={aura} opacity={0.13} className="h-40" />

      <div className="relative z-10 space-y-4">
        {/* Header Badges */}
        <div className="flex flex-wrap items-center justify-between gap-2.5">
          <div className="flex flex-wrap items-center gap-2">
            <span className="rounded-full bg-[#171614] px-2.5 py-0.5 font-mono text-[11px] font-semibold text-[#FAF8F4]">
              {finding.detectionRule.ruleId}
            </span>
            <span className="font-mono text-[11px] font-semibold uppercase tracking-[0.12em] text-[#6A645C]">
              {CATEGORY_LABELS[finding.type]}
            </span>
            <span
              className={`inline-flex items-center gap-1.5 rounded-full border px-2.5 py-0.5 text-xs font-semibold ${sevStyle.badge}`}
            >
              <span
                className={`h-1.5 w-1.5 rounded-full ${sevStyle.dot}`}
                aria-hidden="true"
              />
              {sevStyle.label}
            </span>
          </div>

          <div className="flex items-center gap-2.5">
            <BrandPaletteDots variant={aura} />
            <span className="rounded-full border border-[#E6E0D5] bg-[#FAF8F4] px-3 py-0.5 font-mono text-xs font-semibold text-[#171614] tabular-nums">
              {finding.impact.blockedHours}h blocked ·{" "}
              {finding.impact.affectedProjects} project
              {finding.impact.affectedProjects === 1 ? "" : "s"}
            </span>
          </div>
        </div>

        {/* Title & Explanation */}
        <div>
          <h3 className="font-editorial text-xl font-semibold text-[#171614] sm:text-2xl">
            {finding.title}
          </h3>
          <p className="mt-2 max-w-3xl text-sm leading-relaxed text-[#524C44]">
            {finding.explanation}
          </p>
        </div>

        {/* Affected Role & Projects Chips */}
        <div className="flex flex-wrap items-center gap-2 text-xs">
          {finding.affectedEmployee ? (
            <span className="inline-flex items-center gap-1.5 rounded-full border border-[#DFD8CA] bg-[#F4F0E8] px-3 py-1 font-medium text-[#171614]">
              Role: <strong>{finding.affectedEmployee.role}</strong> (
              {finding.affectedEmployee.name})
              {!finding.affectedEmployee.hasBackup ? (
                <span className="ml-1 rounded-full bg-[#FDF1EE] px-1.5 py-0.5 text-[10px] font-semibold text-[#A52E18]">
                  No backup
                </span>
              ) : null}
            </span>
          ) : null}
          {finding.affectedProjects.map((project) => (
            <span
              key={project.id}
              className="rounded-full border border-[#E6E0D5] bg-white px-2.5 py-1 text-[#5E584F]"
            >
              {project.name}
            </span>
          ))}
        </div>

        {/* Evidence Panel */}
        <dl className="grid grid-cols-2 gap-3 sm:grid-cols-4">
          {finding.evidence.map((item) => (
            <div
              key={item.label}
              className="rounded-2xl border border-[#EAE4D8] bg-[#FAF8F4] px-3.5 py-3"
            >
              <dt className="text-[11px] font-medium text-[#7A7368]">
                {item.label}
              </dt>
              <dd className="mt-1 text-sm font-semibold text-[#171614] tabular-nums">
                {item.value}
              </dd>
            </div>
          ))}
        </dl>

        {/* Expandable Detection Rule & Formula */}
        <div className="rounded-2xl border border-[#E8E2D6] bg-[#F7F4EE]">
          <button
            type="button"
            onClick={() => setShowRule((prev) => !prev)}
            aria-expanded={showRule}
            className="flex w-full items-center justify-between px-4 py-3 text-left text-xs font-semibold text-[#171614]"
          >
            <span>
              Detection Rule, Formula &amp; Severity Classification (
              {finding.affectedTasks.length} supporting tasks)
            </span>
            <ChevronDownIcon
              className={`h-4 w-4 text-[#6A645C] transition-transform ${
                showRule ? "rotate-180" : ""
              }`}
            />
          </button>

          {showRule ? (
            <div className="space-y-2.5 border-t border-[#E6E0D5] px-4 py-3.5 text-xs">
              <p className="text-[#5E584F]">
                <strong className="text-[#171614]">Rule threshold: </strong>
                {finding.detectionRule.thresholdSummary}
              </p>
              <p className="font-mono text-[11px] text-[#2C2925]">
                Formula: {finding.detectionRule.formula}
              </p>
              <p className="font-mono text-[11px] font-semibold text-[#0E5E6F]">
                Calculation: {finding.detectionRule.calculation}
              </p>
              <p className="text-[#5E584F]">
                <strong className="text-[#171614]">Severity logic: </strong>
                {finding.detectionRule.severityRationale}
              </p>
              <p className="font-mono text-[11px] text-[#6A645C]">
                Impact math: {finding.impact.formula}
              </p>
            </div>
          ) : null}
        </div>

        {/* Recommended Intervention */}
        <div className="rounded-2xl border border-[#D4E6DF] bg-[#F1F8F5]">
          <button
            type="button"
            onClick={() => setShowRec((prev) => !prev)}
            aria-expanded={showRec}
            className="flex w-full items-center justify-between px-4 py-3 text-left text-xs font-semibold text-[#103D33]"
          >
            <span className="inline-flex items-center gap-2">
              <ShieldCheckIcon className="h-4 w-4 text-[#0E5E6F]" />
              Recommended Structural Intervention
            </span>
            <ChevronDownIcon
              className={`h-4 w-4 text-[#0E5E6F] transition-transform ${
                showRec ? "rotate-180" : ""
              }`}
            />
          </button>

          {showRec ? (
            <div className="space-y-2 border-t border-[#D4E6DF] px-4 py-3.5 text-xs leading-relaxed text-[#144B3F]">
              <p>
                <strong className="text-[#103D33]">Suggested action: </strong>
                {finding.recommendedIntervention.suggestedAction}
              </p>
              <p>
                <strong className="text-[#103D33]">Reason: </strong>
                {finding.recommendedIntervention.reason}
              </p>
              <p>
                <strong className="text-[#103D33]">Expected effect: </strong>
                {finding.recommendedIntervention.expectedEffect}
              </p>
              <div>
                <p className="font-semibold text-[#103D33]">Assumptions:</p>
                <ul className="mt-1 list-disc space-y-0.5 pl-4 text-[#1E5649]">
                  {finding.recommendedIntervention.assumptions.map(
                    (assumption) => (
                      <li key={assumption}>{assumption}</li>
                    )
                  )}
                </ul>
              </div>
            </div>
          ) : null}
        </div>
      </div>
    </article>
  );
}

export function IntelligenceExplorer({
  report,
}: {
  report: IntelligenceReport;
}) {
  const [selectedCategory, setSelectedCategory] = useState<
    "all" | DetectionCategory
  >("all");
  const [selectedSeverity, setSelectedSeverity] = useState<
    "all" | FindingSeverity
  >("all");

  const filteredFindings = useMemo(() => {
    return report.findings.filter((finding) => {
      if (selectedCategory !== "all" && finding.type !== selectedCategory) {
        return false;
      }
      if (selectedSeverity !== "all" && finding.severity !== selectedSeverity) {
        return false;
      }
      return true;
    });
  }, [report.findings, selectedCategory, selectedSeverity]);

  const categories = Object.keys(CATEGORY_LABELS) as DetectionCategory[];
  const severities: FindingSeverity[] = ["critical", "high", "medium", "low"];

  return (
    <div className="space-y-6">
      {/* Overall Deduplicated Risk Summary */}
      <section aria-labelledby="risk-summary-heading" className="space-y-3">
        <h2 id="risk-summary-heading" className="sr-only">
          Overall risk summary
        </h2>
        <dl className="grid grid-cols-2 gap-3 lg:grid-cols-5">
          <div className="rounded-[20px] border border-[#E6E0D5] bg-white p-4">
            <dt className="text-xs font-medium text-[#7A7368]">
              Detected Findings
            </dt>
            <dd className="font-editorial mt-1 text-3xl font-semibold tabular-nums text-[#171614]">
              {report.findings.length}
            </dd>
            <p className="mt-1 text-[11px] text-[#6A645C]">
              Across 5 deterministic rules
            </p>
          </div>

          <div className="rounded-[20px] border border-[#E6E0D5] bg-white p-4">
            <dt className="text-xs font-medium text-[#7A7368]">
              Unique Blocked Tasks
            </dt>
            <dd className="font-editorial mt-1 text-3xl font-semibold tabular-nums text-[#171614]">
              {report.impact.totalBlockedTasks}
            </dd>
            <p className="mt-1 text-[11px] text-[#6A645C]">
              Deduplicated by task ID
            </p>
          </div>

          <div className="rounded-[20px] border border-[#E6E0D5] bg-white p-4">
            <dt className="text-xs font-medium text-[#7A7368]">
              Unique Blocked Hours
            </dt>
            <dd className="font-editorial mt-1 text-3xl font-semibold tabular-nums text-[#171614]">
              {report.impact.totalBlockedHours}h
            </dd>
            <p className="mt-1 text-[11px] text-[#6A645C]">
              Never double-counted
            </p>
          </div>

          <div className="rounded-[20px] border border-[#E6E0D5] bg-white p-4">
            <dt className="text-xs font-medium text-[#7A7368]">
              Affected Projects
            </dt>
            <dd className="font-editorial mt-1 text-3xl font-semibold tabular-nums text-[#171614]">
              {report.impact.affectedProjects} / {report.impact.totalProjects}
            </dd>
            <p className="mt-1 text-[11px] text-[#6A645C]">
              {report.impact.employeesInvolved} roles involved
            </p>
          </div>

          <div className="col-span-2 rounded-[20px] border border-[#E6E0D5] bg-white p-4 lg:col-span-1">
            <dt className="text-xs font-medium text-[#7A7368]">
              Capacity Exposure
            </dt>
            <dd className="font-editorial mt-1 text-3xl font-semibold tabular-nums text-[#171614]">
              {report.impact.capacityExposurePct}%
            </dd>
            <p className="mt-1 text-[11px] text-[#6A645C]">
              Of {report.impact.totalWeeklyCapacityHours}h weekly capacity
            </p>
          </div>
        </dl>

        {/* Deduplicated & Interval-Merged Impact Formula Disclosure */}
        <div className="rounded-2xl border border-[#E8E2D6] bg-[#F7F4EE] px-4 py-3 text-xs text-[#5E584F]">
          {report.impact.hasOverlappingIntervals ? (
            <div className="mb-2 flex flex-wrap items-center gap-3">
              <span className="rounded-full border border-[#F1C9C0] bg-[#FDF1EE] px-2.5 py-0.5 font-mono text-[11px] font-semibold text-[#A52E18]">
                Naive Sum: {report.impact.naiveBlockedHours}h
              </span>
              <span className="font-mono text-[#7A7368]">→</span>
              <span className="rounded-full border border-[#C2DFD5] bg-[#EDF7F3] px-2.5 py-0.5 font-mono text-[11px] font-semibold text-[#115E4D]">
                Merged Elapsed: {report.impact.mergedBlockedHours}h
              </span>
              <span className="font-mono text-[11px] text-[#5E584F]">
                Formula: {report.impact.formulas.intervalMerge}
              </span>
            </div>
          ) : null}
          <p className="font-mono text-[11px] text-[#171614]">
            <strong>No double-counting formula:</strong>{" "}
            {report.impact.formulas.blockedHours}
          </p>
          <p className="mt-1 font-mono text-[11px] text-[#2E2B27]">
            <strong>Estimated exposure (not actual loss):</strong>{" "}
            {report.impact.totalBlockedHours}h × ₹{ASSUMED_BLENDED_RATE_INR}/hr
            (assumed blended rate) ={" "}
            {formatInr(estimateExposureInr(report.impact.totalBlockedHours))}
          </p>
          <p className="mt-1 text-[11px]">
            {report.impact.assumptions[0]} {report.impact.assumptions[1]}
          </p>
        </div>
      </section>

      {/* Positive Control State when zero critical bottlenecks exist */}
      {report.severityBreakdown.critical === 0 ? (
        <section className="rounded-[24px] border border-[#C2DFD5] bg-[#EDF7F3] p-5">
          <div className="flex items-start gap-3">
            <ShieldCheckIcon className="mt-0.5 h-5 w-5 shrink-0 text-[#115E4D]" />
            <div className="space-y-2">
              <h2 className="font-editorial text-xl font-semibold text-[#103D33]">
                No critical bottlenecks detected in this workspace
              </h2>
              <p className="text-xs leading-relaxed text-[#1E5649]">
                All deterministic workflow rules ran against{" "}
                <strong>{report.agencyName}</strong> and found no critical
                structural risks:
              </p>
              <ul className="grid grid-cols-1 gap-2 pt-1 sm:grid-cols-2">
                {report.rulesEvaluated.map((rule) => (
                  <li
                    key={rule.ruleId}
                    className="rounded-xl border border-[#C2DFD5] bg-white/80 px-3 py-2 text-xs text-[#144B3F]"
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

      {/* Severity Breakdown & Category Filter Bar */}
      <section className="space-y-3 rounded-[22px] border border-[#E6E0D5] bg-white p-4">
        <div className="flex flex-wrap items-center justify-between gap-3">
          <div className="flex flex-wrap items-center gap-2">
            <span className="font-mono text-[10px] font-semibold uppercase tracking-[0.12em] text-[#7A7368]">
              Severity
            </span>
            <button
              type="button"
              onClick={() => setSelectedSeverity("all")}
              className={`rounded-full border px-3 py-1 text-xs font-semibold transition-colors ${
                selectedSeverity === "all"
                  ? "border-[#171614] bg-[#171614] text-[#FAF8F4]"
                  : "border-[#E6E0D5] bg-[#FAF8F4] text-[#5E584F] hover:bg-[#F4F0E8]"
              }`}
            >
              All ({report.findings.length})
            </button>
            {severities.map((sev) => {
              const style = SEVERITY_STYLES[sev];
              const count = report.severityBreakdown[sev];
              const active = selectedSeverity === sev;
              return (
                <button
                  key={sev}
                  type="button"
                  onClick={() => setSelectedSeverity(sev)}
                  className={`inline-flex items-center gap-1.5 rounded-full border px-3 py-1 text-xs font-semibold transition-colors ${
                    active
                      ? "border-[#171614] bg-[#171614] text-[#FAF8F4]"
                      : `${style.badge} hover:opacity-90`
                  }`}
                >
                  <span
                    className={`h-1.5 w-1.5 rounded-full ${
                      active ? "bg-white" : style.dot
                    }`}
                    aria-hidden="true"
                  />
                  {style.label} ({count})
                </button>
              );
            })}
          </div>
        </div>

        <div className="flex flex-wrap items-center gap-2 border-t border-[#F0EBE1] pt-3">
          <span className="font-mono text-[10px] font-semibold uppercase tracking-[0.12em] text-[#7A7368]">
            Category
          </span>
          <button
            type="button"
            onClick={() => setSelectedCategory("all")}
            className={`rounded-full border px-3 py-1 text-xs font-semibold transition-colors ${
              selectedCategory === "all"
                ? "border-[#171614] bg-[#171614] text-[#FAF8F4]"
                : "border-[#E6E0D5] bg-[#FAF8F4] text-[#5E584F] hover:bg-[#F4F0E8]"
            }`}
          >
            All Categories
          </button>
          {categories.map((cat) => {
            const active = selectedCategory === cat;
            return (
              <button
                key={cat}
                type="button"
                onClick={() => setSelectedCategory(cat)}
                className={`rounded-full border px-3 py-1 text-xs font-semibold transition-colors ${
                  active
                    ? "border-[#171614] bg-[#171614] text-[#FAF8F4]"
                    : "border-[#E6E0D5] bg-[#FAF8F4] text-[#5E584F] hover:bg-[#F4F0E8]"
                }`}
              >
                {CATEGORY_LABELS[cat]} ({report.categoryCounts[cat]})
              </button>
            );
          })}
        </div>
      </section>

      {/* Findings List */}
      <section aria-label="Detected bottleneck findings" className="space-y-4">
        {filteredFindings.length === 0 ? (
          <div className="rounded-[24px] border border-dashed border-[#DDD6C8] bg-white p-10 text-center text-sm text-[#6A645C]">
            No findings match the current severity and category filters.
          </div>
        ) : (
          filteredFindings.map((finding) => (
            <FindingDetailCard key={finding.id} finding={finding} />
          ))
        )}
      </section>
    </div>
  );
}
