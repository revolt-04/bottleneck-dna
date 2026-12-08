"use client";

import { useState } from "react";
import {
  BRAND_AURA_PRESETS,
  BrandAuraBackdrop,
  BrandPaletteDots,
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
  const [showBreakdown, setShowBreakdown] = useState(false);
  const style = SEVERITY_STYLES[metric.severity];
  const auraVariant = AURA_SEQUENCE[index % AURA_SEQUENCE.length] ?? "flow";
  const auraLabel = BRAND_AURA_PRESETS[auraVariant].label;
  const indexLabel = String(index + 1).padStart(2, "0");
  const breakdownId = `breakdown-${metric.id}`;

  return (
    <article className="relative flex flex-col justify-between overflow-hidden rounded-[22px] border border-[#E6E0D5] bg-white p-5 shadow-[0_1px_3px_rgba(23,22,20,0.03)] transition-all hover:border-[#D5CCBD] hover:shadow-[0_6px_20px_rgba(23,22,20,0.05)]">
      {/* Subtle Image-1 chromatic corner aura */}
      <BrandAuraBackdrop
        variant={auraVariant}
        opacity={0.14}
        className="h-36"
      />

      <div className="relative z-10">
        {/* Top Editorial Index Bar (Image 1 signature) */}
        <div className="flex items-center justify-between gap-2 pb-3">
          <span className="font-mono text-[10px] font-semibold uppercase tracking-[0.14em] text-[#7A7368]">
            {auraLabel}
          </span>
          <div className="flex items-center gap-2">
            <span className="h-px w-6 bg-[#CFC7B9]" aria-hidden="true" />
            <span className="font-mono text-[11px] font-semibold text-[#5E584F]">
              {indexLabel}
            </span>
          </div>
        </div>

        <div className="flex items-start justify-between gap-3">
          <h3 className="text-sm font-semibold text-[#2E2B27]">
            {metric.label}
          </h3>
          <span
            className={`inline-flex shrink-0 items-center gap-1.5 rounded-full border px-2.5 py-0.5 text-[11px] font-semibold ${style.badge}`}
          >
            <span
              className={`h-1.5 w-1.5 rounded-full ${style.dot}`}
              aria-hidden="true"
            />
            {style.label}
          </span>
        </div>

        <p className="font-editorial mt-3 text-4xl font-semibold tracking-tight text-[#171614] tabular-nums">
          {metric.formattedValue}
        </p>
        <p className="mt-1.5 text-xs leading-relaxed text-[#645E55]">
          {metric.subtext}
        </p>
      </div>

      {/* Always-visible Formula + Tri-dot Signature */}
      <div className="relative z-10 mt-4 space-y-2.5 border-t border-[#EFEAE0] pt-3.5">
        <div className="rounded-xl border border-[#E8E2D6] bg-[#F7F4EE] px-3 py-2.5">
          <div className="flex items-center justify-between gap-2">
            <p className="font-mono text-[10px] font-semibold uppercase tracking-[0.12em] text-[#7A7368]">
              Formula
            </p>
            <BrandPaletteDots variant={auraVariant} />
          </div>
          <p className="mt-1 break-words font-mono text-[11px] leading-relaxed text-[#2C2925]">
            {metric.formula}
          </p>
        </div>

        <button
          type="button"
          onClick={() => setShowBreakdown((prev) => !prev)}
          aria-expanded={showBreakdown}
          aria-controls={breakdownId}
          className="flex w-full items-center justify-between rounded-xl px-2 py-1.5 text-left text-xs font-semibold text-[#171614] transition-colors hover:bg-[#F4F0E8]"
        >
          <span>
            {showBreakdown ? "Hide live calculation" : "Show live calculation"}
          </span>
          <ChevronDownIcon
            className={`h-4 w-4 text-[#6A645C] transition-transform ${
              showBreakdown ? "rotate-180" : ""
            }`}
          />
        </button>

        {showBreakdown ? (
          <div
            id={breakdownId}
            className="rounded-xl border border-[#E2DACB] bg-[#FAF8F4] px-3 py-2.5 text-xs"
          >
            <p className="font-mono text-[11px] leading-relaxed text-[#171614]">
              {metric.calculationBreakdown}
            </p>
            <p className="mt-1.5 text-[11px] text-[#6A645C]">
              Source: {metric.sourceScope} ({metric.supportingTaskIds.length}{" "}
              records)
            </p>
          </div>
        ) : null}
      </div>
    </article>
  );
}
