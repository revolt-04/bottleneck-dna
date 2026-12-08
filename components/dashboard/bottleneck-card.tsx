"use client";

import { useState } from "react";
import { ChevronDownIcon, ShieldCheckIcon } from "@/components/ui/icons";
import type { DetectedBottleneck, MetricSeverity } from "@/lib/domain/types";

const SEVERITY_BADGE: Record<MetricSeverity, string> = {
  critical: "border-[#F1C9C0] bg-[#FDF1EE] text-[#A52E18]",
  watch: "border-[#E9D7B0] bg-[#FDF6E7] text-[#855A10]",
  healthy: "border-[#C2DFD5] bg-[#EDF7F3] text-[#115E4D]",
};

interface BottleneckCardProps {
  bottleneck: DetectedBottleneck;
}

export function BottleneckCard({ bottleneck }: BottleneckCardProps) {
  const [expanded, setExpanded] = useState(false);

  return (
    <article className="rounded-[20px] border border-[#E6E0D5] bg-white p-4 shadow-[0_1px_2px_rgba(23,22,20,0.03)] sm:px-5">
      <div className="flex flex-wrap items-center justify-between gap-2">
        <div className="flex flex-wrap items-center gap-2">
          <span className="rounded-full bg-[#171614] px-2 py-0.5 font-mono text-[10px] font-semibold text-[#FAF8F4]">
            {bottleneck.ruleId}
          </span>
          <span className="font-mono text-[10px] font-semibold uppercase tracking-[0.1em] text-[#7A7368]">
            {bottleneck.ruleName}
          </span>
        </div>

        <span
          className={`inline-flex items-center rounded-full border px-2.5 py-0.5 font-mono text-[11px] font-semibold tabular-nums ${
            SEVERITY_BADGE[bottleneck.severity]
          }`}
        >
          {bottleneck.impactedHours}h · {bottleneck.affectedProjectIds.length}{" "}
          projects
        </span>
      </div>

      <h3 className="font-editorial mt-2 text-lg font-semibold text-[#171614] sm:text-xl">
        {bottleneck.title}
      </h3>
      <p className="mt-1 line-clamp-2 text-xs leading-relaxed text-[#5E584F]">
        {bottleneck.structuralExplanation}
      </p>

      {/* Compact inline evidence strip + Details toggle */}
      <div className="mt-3 flex flex-wrap items-center justify-between gap-2 border-t border-[#F0EBE1] pt-3">
        <div className="flex flex-wrap items-center gap-1.5 text-[11px]">
          {bottleneck.evidence.map((item) => (
            <span
              key={item.label}
              className="rounded-full border border-[#EAE4D8] bg-[#FAF8F4] px-2.5 py-0.5 text-[#4C463E]"
            >
              <span className="text-[#7A7368]">{item.label}:</span>{" "}
              <strong className="font-semibold text-[#171614]">
                {item.value}
              </strong>
            </span>
          ))}
        </div>

        <button
          type="button"
          onClick={() => setExpanded((prev) => !prev)}
          aria-expanded={expanded}
          className="inline-flex shrink-0 items-center gap-1 rounded-full border border-[#DDD6C8] bg-[#FAF8F4] px-3 py-1 text-xs font-semibold text-[#171614] hover:bg-[#EFEAE0]"
        >
          <span>{expanded ? "Hide details" : "Details"}</span>
          <ChevronDownIcon
            className={`h-3.5 w-3.5 text-[#6A645C] transition-transform ${
              expanded ? "rotate-180" : ""
            }`}
          />
        </button>
      </div>

      {expanded ? (
        <div className="mt-3 space-y-2.5 border-t border-[#E6E0D5] pt-3 text-xs">
          <div className="rounded-xl border border-[#E8E2D6] bg-[#F7F4EE] px-3.5 py-2.5 font-mono text-[11px]">
            <p className="text-[#2C2925]">{bottleneck.formula}</p>
            <p className="mt-1 font-semibold text-[#0E5E6F]">
              → {bottleneck.calculationBreakdown}
            </p>
          </div>
          <div className="flex items-start gap-2 rounded-xl border border-[#D4E6DF] bg-[#F1F8F5] px-3.5 py-2.5 text-[#144B3F]">
            <ShieldCheckIcon className="mt-0.5 h-3.5 w-3.5 shrink-0 text-[#0E5E6F]" />
            <p>{bottleneck.blamelessContext}</p>
          </div>
        </div>
      ) : null}
    </article>
  );
}
