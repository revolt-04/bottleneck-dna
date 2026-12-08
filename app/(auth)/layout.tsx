import type { ReactNode } from "react";
import {
  BrandAuraBackdrop,
  BrandPaletteDots,
} from "@/components/ui/brand-aura";
import { BrandDnaIcon, ShieldCheckIcon } from "@/components/ui/icons";

export default function AuthLayout({ children }: { children: ReactNode }) {
  return (
    <div className="min-h-screen bg-[#FAF8F4] text-[#171614] lg:grid lg:grid-cols-12">
      {/* Left Brand Showcase Panel (Image 1 + Image 2 aesthetic) */}
      <aside className="relative hidden flex-col justify-between overflow-hidden border-r border-[#E2DACB] bg-[#F2ECE0] p-10 lg:col-span-5 lg:flex xl:p-12">
        <BrandAuraBackdrop variant="flow" opacity={0.34} />
        <BrandAuraBackdrop variant="radiance" opacity={0.28} />

        <div className="relative z-10 flex items-center justify-between gap-4">
          <div className="flex items-center gap-2.5">
            <span className="flex h-9 w-9 items-center justify-center rounded-full bg-[#171614] text-[#FAF8F4]">
              <BrandDnaIcon className="h-4 w-4" />
            </span>
            <span className="text-base font-bold tracking-tight text-[#171614]">
              BottleneckDNA
            </span>
          </div>
          <BrandPaletteDots variant="flow" />
        </div>

        <div className="relative z-10 my-auto max-w-md space-y-6">
          <div className="flex items-center gap-3">
            <span className="font-mono text-[11px] font-semibold uppercase tracking-[0.14em] text-[#5E584F]">
              STRUCTURAL WORKFLOW DIAGNOSTICS
            </span>
            <span className="h-px flex-1 bg-[#CFC7B9]" aria-hidden="true" />
          </div>

           <h2 className="font-editorial text-4xl leading-[1.08] font-semibold text-[#171614] xl:text-[42px]">
            See what is <span className="italic font-normal">actually</span>{" "}
            slowing your team down.
          </h2>

          <p className="text-sm leading-relaxed text-[#4C463E]">
            Built for 5–50 person industry studios, product teams, and campus
            innovation cells. Uncover hidden approval queues and single-role
            dependency hubs using deterministic rules and visible formulas.
          </p>

          <dl className="grid grid-cols-1 gap-3 pt-2">
            <div className="rounded-2xl border border-[#E2DACB] bg-white/75 px-4 py-3 backdrop-blur-xs">
              <dt className="font-mono text-[10px] font-semibold uppercase tracking-[0.12em] text-[#6A645C]">
                01 · Transparent Math
              </dt>
              <dd className="mt-1 text-xs font-medium text-[#171614]">
                Every KPI shows its exact formula and live calculation—never AI
                guessing.
              </dd>
            </div>
            <div className="rounded-2xl border border-[#E2DACB] bg-white/75 px-4 py-3 backdrop-blur-xs">
              <dt className="font-mono text-[10px] font-semibold uppercase tracking-[0.12em] text-[#6A645C]">
                02 · Blameless by Design
              </dt>
              <dd className="mt-1 text-xs font-medium text-[#171614]">
                Pinpoints workflow structure and routing issues, never scores
                employees.
              </dd>
            </div>
          </dl>
        </div>

        <div className="relative z-10 flex items-center justify-between gap-4 border-t border-[#DDD5C6] pt-5 text-xs text-[#5E584F]">
          <span className="inline-flex items-center gap-1.5 font-medium text-[#171614]">
            <ShieldCheckIcon className="h-4 w-4 text-[#0E5E6F]" />
            Blameless structural diagnostics
          </span>
          <span className="font-mono text-[11px]">CAMPUS &amp; INDUSTRY TEAMS</span>
        </div>
      </aside>

      {/* Right Form Panel */}
      <main className="flex min-h-screen flex-col items-center justify-center px-5 py-10 sm:px-8 lg:col-span-7">
        <div className="w-full max-w-md">
          {/* Mobile Brand Header */}
          <div className="mb-8 flex items-center justify-between lg:hidden">
            <div className="flex items-center gap-2.5">
              <span className="flex h-8 w-8 items-center justify-center rounded-full bg-[#171614] text-[#FAF8F4]">
                <BrandDnaIcon className="h-4 w-4" />
              </span>
              <span className="text-base font-bold tracking-tight text-[#171614]">
                BottleneckDNA
              </span>
            </div>
            <BrandPaletteDots variant="flow" />
          </div>

          {children}
        </div>
      </main>
    </div>
  );
}
