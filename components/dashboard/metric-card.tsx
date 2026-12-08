"use client";

import { useState } from "react";
import {
  BrandAuraBackdrop,
  type BrandAuraVariant,
} from "@/components/ui/brand-aura";
import { ChevronDownIcon } from "@/components/ui/icons";
import type { MetricCardData, MetricSeverity } from "@/lib/domain/types";

const SEVERITY_STYLES: Record<
  MetricSeverity,
  { badge: string; dot: string; label: string }
> = {
  critical: {
    badge: "border-[#F1C9C0] bg-[#FDF1EE] text-[#A52E18]",
    dot: "bg-[#DF4B26]",
    label: "High impact",
  },
  watch: {
    badge: "border-[#E9D7B0] bg-[#FDF6E7] text-[#855A10]",
    dot: "bg-[#DF8B17]",
    label: "Watch",
  },
  healthy: {
    badge: "border-[#C2DFD5] bg-[#EDF7F3] text-[#115E4D]",
    dot: "bg-[#1B8A72]",
    label: "Healthy",
  },
};

const AURA_SEQUENCE: readonly BrandAuraVariant[] = [
  "flow",
  "balance",
  "shift",
  "radiance",
  "echo",
  "cycle",
];

interface MetricCardProps {
  metric: MetricCardData;
  index: number;
}

export function MetricCard({ metric, index }: MetricCardProps) {
  const [showFormula, setShowFormula] = useState(false);
  const style = SEVERITY_STYLES[metric.severity];
  const auraVariant = AURA_SEQUENCE[index % AURA_SEQUENCE.length] ?? "flow";
  const breakdownId = `breakdown-${metric.id}`;

  return (
    <article className="relative flex flex-col justify-between overflow-hidden rounded-[20px] border border-[#E6E0D5] bg-white p-4 shadow-[0_1px_2px_rgba(23,22,20,0.03)] transition-colors hover:border-[#D5CCBD]">
      <BrandAuraBackdrop
        variant={auraVariant}
        opacity={0.1}
        className="h-24"
      />

      <div className="relative z-10">
        <div className="flex items-center justify-between gap-2">
          <h3 className="text-xs font-semibold text-[#5E584F]">
            {metric.label}
          </h3>
          <span
            className={`inline-flex shrink-0 items-center gap-1 rounded-full border px-2 py-0.5 text-[10px] font-semibold ${style.badge}`}
          >
            <span
              className={`h-1.5 w-1.5 rounded-full ${style.dot}`}
              aria-hidden="true"
            />
            {style.label}
          </span>
        </div>

        <p className="font-editorial mt-2 text-3xl font-semibold tracking-tight text-[#171614] tabular-nums">
          {metric.formattedValue}
        </p>
        <p className="mt-1 line-clamp-2 text-xs leading-relaxed text-[#645E55]">
          {metric.subtext}
        </p>
      </div>

      {/* Progressive disclosure for Formula & Live Calculation */}
      <div className="relative z-10 mt-3 border-t border-[#F0EBE1] pt-2.5">
        <button
          type="button"
          onClick={() => setShowFormula((prev) => !prev)}
          aria-expanded={showFormula}
          aria-controls={breakdownId}
          className="flex w-full items-center justify-between rounded-lg px-1 py-0.5 text-left text-[11px] font-semibold text-[#5E584F] transition-colors hover:text-[#171614]"
        >
          <span>{showFormula ? "Hide formula" : "Formula & calculation"}</span>
          <ChevronDownIcon
            className={`h-3.5 w-3.5 transition-transform ${
              showFormula ? "rotate-180" : ""
            }`}
          />
        </button>

        {showFormula ? (
          <div
            id={breakdownId}
            className="mt-2 space-y-1.5 rounded-xl border border-[#E8E2D6] bg-[#F7F4EE] px-3 py-2 text-[11px]"
          >
            <p className="break-words font-mono text-[#2C2925]">
              {metric.formula}
            </p>
            <p className="font-mono font-semibold text-[#0E5E6F]">
              → {metric.calculationBreakdown}
            </p>
            <p className="text-[10px] text-[#7A7368]">
              {metric.sourceScope} ({metric.supportingTaskIds.length} records)
            </p>
          </div>
        ) : null}
      </div>
    </article>
  );
}
