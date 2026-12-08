import type { Metadata } from "next";
import Link from "next/link";
import { WorkspaceSetupWizard } from "@/components/setup/workspace-setup-wizard";

export const metadata: Metadata = {
  title: "Setup & Import Data",
  description:
    "Connect your agency's manual workflows, upload CSV/JSON exports from PM tools, or push data via REST API into BOTTLENECK DNA.",
};

export default function SetupPage() {
  return (
    <div className="space-y-6">
      <section className="flex flex-col gap-3 sm:flex-row sm:items-end sm:justify-between">
        <div>
          <p className="font-mono text-[11px] font-semibold uppercase tracking-[0.12em] text-[#7A7368]">
            Workspace Onboarding
          </p>
          <h1 className="font-editorial mt-1 text-3xl font-semibold tracking-tight text-[#171614] sm:text-4xl">
            Connect or Upload Agency Data
          </h1>
          <p className="mt-1 text-xs text-[#6A645C]">
            Enter tasks manually, upload a CSV/JSON export from your PM/CRM
            tool, or push directly via API to diagnose your real bottlenecks.
          </p>
        </div>

        <Link
          href="/"
          className="inline-flex shrink-0 items-center rounded-full border border-[#DDD6C8] bg-white px-4 py-2 text-xs font-semibold text-[#171614] hover:bg-[#F4F0E8]"
        >
          Go to Dashboard →
        </Link>
      </section>

      <WorkspaceSetupWizard />
    </div>
  );
}
