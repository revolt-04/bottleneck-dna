"use client";

import Link from "next/link";
import { useMemo, useState } from "react";
import { ChevronDownIcon, ShieldCheckIcon } from "@/components/ui/icons";
import { useWorkspace } from "@/components/workspace/workspace-provider";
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
  single_point_of_failure: "Single Point of Failure",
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

/**
 * Produces a concise, contextual 1-line recommended action without altering
 * underlying recommendation data—especially tailored for Long Waiting Times
 * so 12 waiting-time cards don't repeat identical boilerplate.
 */
function getConciseActionLine(finding: IntelligenceFinding): string {
  if (finding.type === "long_waiting_times") {
    const waitEvidence = finding.evidence[0]?.value ?? "";
    const downstreamEvidence = finding.evidence[3]?.value ?? "";
    const statusEvidence = finding.evidence[1]?.value ?? "";
    const isApproval = statusEvidence.includes("waiting approval");
    const hasDownstream =
      downstreamEvidence.length > 0 && !downstreamEvidence.startsWith("0 ");
    const target = isApproval ? "approval" : "blocked task";
    return `Escalate this ${target}: ${waitEvidence}${hasDownstream ? `, delaying ${downstreamEvidence}` : ""}.`;
  }

  const raw = finding.recommendedIntervention.suggestedAction;
  const firstSentence = raw.split(/\.\s+/)[0];
  return firstSentence ? `${firstSentence.replace(/\.$/, "")}.` : raw;
}

function FindingDetailCard({
  finding,
  methodologyHref,
}: {
  finding: IntelligenceFinding;
  methodologyHref: string;
}) {
  const [expanded, setExpanded] = useState(false);
  const sevStyle = SEVERITY_STYLES[finding.severity];
  const conciseAction = getConciseActionLine(finding);
  const detailsId = `finding-details-${finding.id}`;

  return (
    <article className="rounded-[20px] border border-[#E6E0D5] bg-white px-4 py-4 shadow-[0_1px_2px_rgba(23,22,20,0.03)] transition-colors hover:border-[#D5CCBD] sm:px-5">
      {/* Collapsed Header & Summary */}
      <div className="flex flex-col gap-3 sm:flex-row sm:items-start sm:justify-between">
        <div className="min-w-0 flex-1 space-y-1.5">
          <div className="flex flex-wrap items-center gap-2">
            <span className="rounded-full bg-[#171614] px-2 py-0.5 font-mono text-[10px] font-semibold text-[#FAF8F4]">
              {finding.detectionRule.ruleId}
            </span>
            <span className="font-mono text-[10px] font-semibold uppercase tracking-[0.1em] text-[#7A7368]">
              {CATEGORY_LABELS[finding.type]}
            </span>
            <span
              className={`inline-flex items-center gap-1 rounded-full border px-2 py-0.5 text-[11px] font-semibold ${sevStyle.badge}`}
            >
              <span
                className={`h-1.5 w-1.5 rounded-full ${sevStyle.dot}`}
                aria-hidden="true"
              />
              {sevStyle.label}
            </span>
            {finding.affectedEmployee ? (
              <span className="text-xs text-[#6A645C]">
                · <strong className="font-medium text-[#171614]">{finding.affectedEmployee.name}</strong>
                {!finding.affectedEmployee.hasBackup ? (
                  <span className="ml-1.5 rounded-full bg-[#FDF1EE] px-1.5 py-0.5 text-[10px] font-semibold text-[#A52E18]">
                    No backup
                  </span>
                ) : null}
              </span>
            ) : null}
          </div>

          <h3 className="font-editorial text-lg font-semibold leading-snug text-[#171614] sm:text-xl">
            {finding.title}
          </h3>

          <p className="line-clamp-2 text-xs leading-relaxed text-[#5E584F]">
            {finding.explanation}
          </p>
        </div>

        {/* Key Impact Metrics (compact right column) */}
        <div className="flex shrink-0 flex-wrap items-center gap-2 sm:flex-col sm:items-end">
          <div className="flex items-center gap-1.5 font-mono text-xs tabular-nums">
            <span className="rounded-full border border-[#E6E0D5] bg-[#FAF8F4] px-2.5 py-0.5 font-semibold text-[#171614]">
              {finding.impact.blockedHours}h
            </span>
            <span className="rounded-full border border-[#E6E0D5] bg-[#FAF8F4] px-2.5 py-0.5 text-[#5E584F]">
              {finding.impact.affectedProjects} proj
            </span>
            <span className="rounded-full border border-[#E6E0D5] bg-[#FAF8F4] px-2.5 py-0.5 text-[#5E584F]">
              {finding.affectedTasks.length} tasks
            </span>
          </div>
        </div>
      </div>

      {/* Concise Recommended Action + Expand Toggle */}
      <div className="mt-3 flex flex-col gap-2 border-t border-[#F0EBE1] pt-3 sm:flex-row sm:items-center sm:justify-between">
        <p className="min-w-0 text-xs text-[#144B3F]">
          <span className="font-semibold text-[#0E5E6F]">Next step: </span>
          {conciseAction}
        </p>

        <button
          type="button"
          onClick={() => setExpanded((prev) => !prev)}
          aria-expanded={expanded}
          aria-controls={detailsId}
          className="inline-flex shrink-0 items-center gap-1.5 self-start rounded-full border border-[#DDD6C8] bg-[#FAF8F4] px-3 py-1 text-xs font-semibold text-[#171614] transition-colors hover:bg-[#EFEAE0] sm:self-auto"
        >
          <span>{expanded ? "Hide details" : "View evidence"}</span>
          <ChevronDownIcon
            className={`h-3.5 w-3.5 text-[#6A645C] transition-transform ${
              expanded ? "rotate-180" : ""
            }`}
          />
        </button>
      </div>

      {/* Expanded Details: Evidence | Why Detected | Recommended Action */}
      {expanded ? (
        <div
          id={detailsId}
          className="mt-4 grid grid-cols-1 gap-4 border-t border-[#E6E0D5] pt-4 lg:grid-cols-3"
        >
          {/* 1. Evidence */}
          <div className="space-y-2.5 rounded-2xl border border-[#EAE4D8] bg-[#FAF8F4] p-3.5 text-xs">
            <p className="font-mono text-[10px] font-semibold uppercase tracking-[0.12em] text-[#7A7368]">
              Evidence
            </p>
            <dl className="space-y-1.5">
              {finding.evidence.map((item) => (
                <div
                  key={item.label}
                  className="flex items-baseline justify-between gap-2"
                >
                  <dt className="text-[#6A645C]">{item.label}</dt>
                  <dd className="text-right font-semibold text-[#171614] tabular-nums">
                    {item.value}
                  </dd>
                </div>
              ))}
            </dl>

            {finding.affectedProjects.length > 0 ? (
              <div className="border-t border-[#EAE4D8] pt-2">
                <p className="mb-1 text-[10px] font-semibold uppercase tracking-wider text-[#7A7368]">
                  Projects ({finding.affectedProjects.length})
                </p>
                <div className="flex flex-wrap gap-1">
                  {finding.affectedProjects.map((project) => (
                    <span
                      key={project.id}
                      className="rounded-full border border-[#E2DACB] bg-white px-2 py-0.5 text-[11px] text-[#4C463E]"
                    >
                      {project.name}
                    </span>
                  ))}
                </div>
              </div>
            ) : null}

            <div className="border-t border-[#EAE4D8] pt-2">
              <p className="mb-1 text-[10px] font-semibold uppercase tracking-wider text-[#7A7368]">
                Supporting tasks ({finding.affectedTasks.length})
              </p>
              <ul className="max-h-28 space-y-1 overflow-y-auto pr-1 text-[11px] text-[#4C463E]">
                {finding.affectedTasks.map((task) => (
                  <li
                    key={task.id}
                    className="flex items-center justify-between gap-2"
                  >
                    <span className="truncate">{task.title}</span>
                    <span className="shrink-0 font-mono text-[10px] text-[#7A7368]">
                      {task.blockedHours > 0
                        ? `${task.blockedHours}h`
                        : task.status.replace("_", " ")}
                    </span>
                  </li>
                ))}
              </ul>
            </div>
          </div>

          {/* 2. Why Detected */}
          <div className="space-y-2 rounded-2xl border border-[#E8E2D6] bg-[#F7F4EE] p-3.5 text-xs">
            <div className="flex items-center justify-between gap-2">
              <p className="font-mono text-[10px] font-semibold uppercase tracking-[0.12em] text-[#7A7368]">
                Why detected
              </p>
              <Link
                href={methodologyHref}
                className="text-[11px] font-semibold text-[#0E5E6F] underline underline-offset-2 hover:text-[#171614]"
              >
                Full rules
              </Link>
            </div>
            <p className="text-[#4C463E]">
              <strong className="text-[#171614]">Rule:</strong>{" "}
              {finding.detectionRule.ruleName} ({finding.detectionRule.ruleId})
            </p>
            <p className="text-[#5E584F]">
              <strong className="text-[#171614]">Threshold:</strong>{" "}
              {finding.detectionRule.thresholdSummary}
            </p>
            <p className="rounded-lg bg-white/80 px-2.5 py-1.5 font-mono text-[11px] text-[#171614]">
              {finding.detectionRule.formula}
            </p>
            <p className="font-mono text-[11px] font-semibold text-[#0E5E6F]">
              {finding.detectionRule.calculation}
            </p>
            <p className="text-[#5E584F]">
              <strong className="text-[#171614]">Severity:</strong>{" "}
              {finding.detectionRule.severityRationale}
            </p>
          </div>

          {/* 3. Recommended Action */}
          <div className="space-y-2 rounded-2xl border border-[#D4E6DF] bg-[#F1F8F5] p-3.5 text-xs leading-relaxed text-[#144B3F]">
            <p className="font-mono text-[10px] font-semibold uppercase tracking-[0.12em] text-[#0E5E6F]">
              Recommended action
            </p>
            <p className="font-medium text-[#103D33]">
              {finding.recommendedIntervention.suggestedAction}
            </p>
            <p>
              <strong className="text-[#103D33]">Why:</strong>{" "}
              {finding.recommendedIntervention.reason}
            </p>
            <p>
              <strong className="text-[#103D33]">Expected effect:</strong>{" "}
              {finding.recommendedIntervention.expectedEffect}
            </p>
            <div className="border-t border-[#D4E6DF] pt-2">
              <p className="text-[10px] font-semibold uppercase tracking-wider text-[#0E5E6F]">
                Assumptions
              </p>
              <ul className="mt-1 list-disc space-y-0.5 pl-4 text-[11px] text-[#1E5649]">
                {finding.recommendedIntervention.assumptions.map(
                  (assumption) => (
                    <li key={assumption}>{assumption}</li>
                  )
                )}
              </ul>
            </div>
          </div>
        </div>
      ) : null}
    </article>
  );
}

export function IntelligenceExplorer({
  report,
}: {
  report: IntelligenceReport;
}) {
  const { buildWorkspaceHref } = useWorkspace();
  const [selectedCategory, setSelectedCategory] = useState<
    "all" | DetectionCategory
  >("all");
  const [selectedSeverity, setSelectedSeverity] = useState<
    "all" | FindingSeverity
  >("all");
  const [showImpactFormula, setShowImpactFormula] = useState(false);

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
  const methodologyHref = buildWorkspaceHref("/methodology");

  return (
    <div className="space-y-5">
      {/* Compact Risk Summary Bar */}
      <section aria-labelledby="risk-summary-heading" className="space-y-2.5">
        <h2 id="risk-summary-heading" className="sr-only">
          Overall risk summary
        </h2>
        <dl className="grid grid-cols-2 gap-3 lg:grid-cols-5">
          <div className="rounded-[18px] border border-[#E6E0D5] bg-white px-4 py-3">
            <dt className="text-[11px] font-medium text-[#7A7368]">Findings</dt>
            <dd className="font-editorial mt-0.5 text-2xl font-semibold tabular-nums text-[#171614]">
              {report.findings.length}
            </dd>
          </div>

          <div className="rounded-[18px] border border-[#E6E0D5] bg-white px-4 py-3">
            <dt className="text-[11px] font-medium text-[#7A7368]">
              Blocked Tasks
            </dt>
            <dd className="font-editorial mt-0.5 text-2xl font-semibold tabular-nums text-[#171614]">
              {report.impact.totalBlockedTasks}
            </dd>
          </div>

          <div className="rounded-[18px] border border-[#E6E0D5] bg-white px-4 py-3">
            <dt className="text-[11px] font-medium text-[#7A7368]">
              {report.impact.hasOverlappingIntervals
                ? "Merged Blocked Hrs"
                : "Unique Blocked Hrs"}
            </dt>
            <dd className="font-editorial mt-0.5 flex items-baseline gap-2 text-2xl font-semibold tabular-nums text-[#171614]">
              <span>{report.impact.totalBlockedHours}h</span>
              {report.impact.hasOverlappingIntervals ? (
                <span className="font-mono text-[11px] font-normal text-[#A52E18] line-through">
                  {report.impact.naiveBlockedHours}h
                </span>
              ) : null}
            </dd>
          </div>

          <div className="rounded-[18px] border border-[#E6E0D5] bg-white px-4 py-3">
            <dt className="text-[11px] font-medium text-[#7A7368]">
              Affected Projects
            </dt>
            <dd className="font-editorial mt-0.5 text-2xl font-semibold tabular-nums text-[#171614]">
              {report.impact.affectedProjects} / {report.impact.totalProjects}
            </dd>
          </div>

          <div className="col-span-2 rounded-[18px] border border-[#E6E0D5] bg-white px-4 py-3 lg:col-span-1">
            <dt className="text-[11px] font-medium text-[#7A7368]">
              Capacity Exposure
            </dt>
            <dd className="font-editorial mt-0.5 text-2xl font-semibold tabular-nums text-[#171614]">
              {report.impact.capacityExposurePct}%
            </dd>
          </div>
        </dl>

        {/* Compact Formula & INR Exposure Bar */}
        <div className="rounded-2xl border border-[#E8E2D6] bg-[#F7F4EE] px-4 py-2.5 text-xs text-[#5E584F]">
          <div className="flex flex-wrap items-center justify-between gap-2">
            <div className="flex flex-wrap items-center gap-2.5">
              {report.impact.hasOverlappingIntervals ? (
                <span className="rounded-full border border-[#C2DFD5] bg-[#EDF7F3] px-2.5 py-0.5 font-mono text-[11px] font-semibold text-[#115E4D]">
                  Naive {report.impact.naiveBlockedHours}h → Merged{" "}
                  {report.impact.mergedBlockedHours}h
                </span>
              ) : (
                <span className="font-mono text-[11px] font-medium text-[#171614]">
                  No double-counting · unique task intervals
                </span>
              )}
              <span className="text-[#9A9286]">·</span>
              <span className="font-mono text-[11px] text-[#2E2B27]">
                Est. exposure:{" "}
                <strong>
                  {formatInr(
                    estimateExposureInr(report.impact.totalBlockedHours)
                  )}
                </strong>{" "}
                (assumed ₹{ASSUMED_BLENDED_RATE_INR}/hr, not actual loss)
              </span>
            </div>

            <button
              type="button"
              onClick={() => setShowImpactFormula((prev) => !prev)}
              aria-expanded={showImpactFormula}
              className="inline-flex items-center gap-1 text-[11px] font-semibold text-[#171614] hover:text-[#0E5E6F]"
            >
              <span>{showImpactFormula ? "Hide formula" : "Formula"}</span>
              <ChevronDownIcon
                className={`h-3.5 w-3.5 transition-transform ${
                  showImpactFormula ? "rotate-180" : ""
                }`}
              />
            </button>
          </div>

          {showImpactFormula ? (
            <div className="mt-2.5 space-y-1 border-t border-[#E6E0D5] pt-2.5 font-mono text-[11px] text-[#2E2B27]">
              <p>Blocked hours: {report.impact.formulas.blockedHours}</p>
              {report.impact.hasOverlappingIntervals ? (
                <p>Interval merge: {report.impact.formulas.intervalMerge}</p>
              ) : null}
              <p>Capacity exposure: {report.impact.formulas.capacityExposure}</p>
            </div>
          ) : null}
        </div>
      </section>

      {/* Positive Control State when zero critical bottlenecks exist */}
      {report.severityBreakdown.critical === 0 ? (
        <section className="rounded-[20px] border border-[#C2DFD5] bg-[#EDF7F3] p-5">
          <div className="flex items-start gap-3">
            <ShieldCheckIcon className="mt-0.5 h-5 w-5 shrink-0 text-[#115E4D]" />
            <div className="space-y-2">
              <h2 className="font-editorial text-xl font-semibold text-[#103D33]">
                No critical bottlenecks detected in this workspace
              </h2>
              <ul className="grid grid-cols-1 gap-2 sm:grid-cols-2">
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

      {/* Compact Severity & Category Filter Bar */}
      <section className="space-y-2.5 rounded-[20px] border border-[#E6E0D5] bg-white p-3.5">
        <div className="flex flex-wrap items-center gap-1.5">
          <span className="mr-1 font-mono text-[10px] font-semibold uppercase tracking-[0.12em] text-[#7A7368]">
            Severity
          </span>
          <button
            type="button"
            onClick={() => setSelectedSeverity("all")}
            className={`rounded-full border px-2.5 py-0.5 text-xs font-semibold transition-colors ${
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
                className={`inline-flex items-center gap-1 rounded-full border px-2.5 py-0.5 text-xs font-semibold transition-colors ${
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

        <div className="flex flex-wrap items-center gap-1.5 border-t border-[#F0EBE1] pt-2.5">
          <span className="mr-1 font-mono text-[10px] font-semibold uppercase tracking-[0.12em] text-[#7A7368]">
            Category
          </span>
          <button
            type="button"
            onClick={() => setSelectedCategory("all")}
            className={`rounded-full border px-2.5 py-0.5 text-xs font-semibold transition-colors ${
              selectedCategory === "all"
                ? "border-[#171614] bg-[#171614] text-[#FAF8F4]"
                : "border-[#E6E0D5] bg-[#FAF8F4] text-[#5E584F] hover:bg-[#F4F0E8]"
            }`}
          >
            All
          </button>
          {categories.map((cat) => {
            const active = selectedCategory === cat;
            return (
              <button
                key={cat}
                type="button"
                onClick={() => setSelectedCategory(cat)}
                className={`rounded-full border px-2.5 py-0.5 text-xs font-semibold transition-colors ${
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

      {/* Compact Findings List */}
      <section aria-label="Detected bottleneck findings" className="space-y-3">
        {filteredFindings.length === 0 ? (
          <div className="rounded-[20px] border border-dashed border-[#DDD6C8] bg-white p-8 text-center text-sm text-[#6A645C]">
            No findings match the active filters.
          </div>
        ) : (
          filteredFindings.map((finding) => (
            <FindingDetailCard
              key={finding.id}
              finding={finding}
              methodologyHref={methodologyHref}
            />
          ))
        )}
      </section>
    </div>
  );
}
