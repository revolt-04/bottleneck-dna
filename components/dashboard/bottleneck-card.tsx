import {
  BRAND_AURA_PRESETS,
  BrandAuraBackdrop,
  BrandPaletteDots,
  type BrandAuraVariant,
} from "@/components/ui/brand-aura";
import { ShieldCheckIcon } from "@/components/ui/icons";
import type {
  BottleneckRuleType,
  DetectedBottleneck,
  MetricSeverity,
} from "@/lib/domain/types";

const SEVERITY_BADGE: Record<MetricSeverity, string> = {
  critical: "border-[#F1C9C0] bg-[#FDF1EE] text-[#A52E18]",
  watch: "border-[#E9D7B0] bg-[#FDF6E7] text-[#855A10]",
  healthy: "border-[#C2DFD5] bg-[#EDF7F3] text-[#115E4D]",
};

const AURA_BY_RULE_TYPE: Record<BottleneckRuleType, BrandAuraVariant> = {
  approval_concentration: "balance",
  dependency_hub: "flow",
  cross_project_handoff: "shift",
};

interface BottleneckCardProps {
  bottleneck: DetectedBottleneck;
}

export function BottleneckCard({ bottleneck }: BottleneckCardProps) {
  const auraVariant = AURA_BY_RULE_TYPE[bottleneck.type];
  const auraMeta = BRAND_AURA_PRESETS[auraVariant];

  return (
    <article className="relative overflow-hidden rounded-[24px] border border-[#E6E0D5] bg-white p-5 shadow-[0_1px_3px_rgba(23,22,20,0.03)] sm:p-6">
      <BrandAuraBackdrop
        variant={auraVariant}
        opacity={0.14}
        className="h-44"
      />

      <div className="relative z-10">
        <div className="flex flex-wrap items-center justify-between gap-2.5">
          <div className="flex flex-wrap items-center gap-2.5">
            <span className="rounded-full bg-[#171614] px-2.5 py-0.5 font-mono text-[11px] font-semibold text-[#FAF8F4]">
              {bottleneck.ruleId}
            </span>
            <span className="font-mono text-[11px] font-semibold uppercase tracking-[0.12em] text-[#6A645C]">
              {bottleneck.ruleName}
            </span>
            <span className="hidden text-xs text-[#A39B8F] sm:inline">·</span>
            <span className="hidden font-mono text-[10px] uppercase tracking-[0.14em] text-[#7A7368] sm:inline">
              {auraMeta.label}
            </span>
          </div>

          <div className="flex items-center gap-2.5">
            <BrandPaletteDots variant={auraVariant} />
            <span
              className={`inline-flex items-center rounded-full border px-3 py-0.5 text-xs font-semibold tabular-nums ${
                SEVERITY_BADGE[bottleneck.severity]
              }`}
            >
              {bottleneck.impactedHours}h blocked ·{" "}
              {bottleneck.affectedProjectIds.length} projects
            </span>
          </div>
        </div>

        <h3 className="font-editorial mt-3.5 text-xl font-semibold text-[#171614] sm:text-2xl">
          {bottleneck.title}
        </h3>
        <p className="mt-2 max-w-3xl text-sm leading-relaxed text-[#524C44]">
          {bottleneck.structuralExplanation}
        </p>

        {/* Proof Grid on Warm Cream Tiles */}
        <dl className="mt-5 grid grid-cols-2 gap-3 sm:grid-cols-4">
          {bottleneck.evidence.map((item) => (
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

        {/* Formula + Live Proof */}
        <div className="mt-4 rounded-2xl border border-[#E8E2D6] bg-[#F7F4EE] px-4 py-3">
          <p className="font-mono text-[10px] font-semibold uppercase tracking-[0.12em] text-[#7A7368]">
            Detection formula &amp; proof
          </p>
          <p className="mt-1 font-mono text-xs text-[#2C2925]">
            {bottleneck.formula}
          </p>
          <p className="mt-1 font-mono text-xs font-semibold text-[#0E5E6F]">
            → {bottleneck.calculationBreakdown}
          </p>
        </div>

        {/* Blameless Structural Context */}
        <div className="mt-3.5 flex items-start gap-2.5 rounded-2xl border border-[#D4E6DF] bg-[#F1F8F5] px-4 py-3 text-xs leading-relaxed text-[#144B3F]">
          <ShieldCheckIcon className="mt-0.5 h-4 w-4 shrink-0 text-[#0E5E6F]" />
          <p>
            <span className="font-semibold">Structural view: </span>
            {bottleneck.blamelessContext}
          </p>
        </div>
      </div>
    </article>
  );
}
