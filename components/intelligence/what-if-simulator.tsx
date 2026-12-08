"use client";

import { useMemo, useState } from "react";
import {
  BrandAuraBackdrop,
  BrandPaletteDots,
} from "@/components/ui/brand-aura";
import { ChevronDownIcon, ShieldCheckIcon } from "@/components/ui/icons";
import type { AgencyDataset } from "@/lib/domain/types";
import { runWhatIfSimulation } from "@/lib/intelligence/simulation";
import type {
  IntelligenceFinding,
  SimulationIntervention,
} from "@/lib/intelligence/types";

function formatDelta(
  delta: number,
  suffix = "",
  lowerIsBetter = true
): { text: string; tone: string } {
  if (delta === 0) {
    return {
      text: `No change (0${suffix})`,
      tone: "border-[#DFD8CA] bg-[#F4F0E8] text-[#5E584F]",
    };
  }
  const improved = lowerIsBetter ? delta < 0 : delta > 0;
  const sign = delta > 0 ? "+" : "";
  return {
    text: `${sign}${delta}${suffix}`,
    tone: improved
      ? "border-[#C2DFD5] bg-[#EDF7F3] text-[#115E4D]"
      : "border-[#F1C9C0] bg-[#FDF1EE] text-[#A52E18]",
  };
}

function FindingMiniList({
  title,
  emptyLabel,
  findings,
  accentClass,
}: {
  title: string;
  emptyLabel: string;
  findings: readonly IntelligenceFinding[];
  accentClass: string;
}) {
  return (
    <div className="rounded-[22px] border border-[#E6E0D5] bg-white p-5">
      <div className="flex items-center justify-between gap-2">
        <h3 className="font-editorial text-lg font-semibold text-[#171614]">
          {title}
        </h3>
        <span
          className={`rounded-full border px-2.5 py-0.5 font-mono text-xs font-semibold ${accentClass}`}
        >
          {findings.length}
        </span>
      </div>

      {findings.length === 0 ? (
        <p className="mt-3 text-xs text-[#7A7368]">{emptyLabel}</p>
      ) : (
        <ul className="mt-3 space-y-2.5">
          {findings.map((finding) => (
            <li
              key={finding.id}
              className="rounded-xl border border-[#EFEAE0] bg-[#FAF8F4] px-3.5 py-2.5"
            >
              <div className="flex items-center justify-between gap-2">
                <span className="font-mono text-[10px] font-semibold uppercase tracking-wider text-[#6A645C]">
                  {finding.detectionRule.ruleId} · {finding.severity}
                </span>
                <span className="font-mono text-[11px] font-semibold text-[#171614] tabular-nums">
                  {finding.impact.blockedHours}h
                </span>
              </div>
              <p className="mt-1 text-xs font-semibold text-[#171614]">
                {finding.title}
              </p>
            </li>
          ))}
        </ul>
      )}
    </div>
  );
}

export function WhatIfSimulator({ dataset }: { dataset: AgencyDataset }) {
  const founderMember =
    dataset.members.find((m) => m.approvalAuthority === "founder") ??
    dataset.members[0];
  const noBackupMember =
    dataset.members.find((m) => (m.backupMemberIds?.length ?? 0) === 0) ??
    founderMember;
  const fallbackPeer =
    dataset.members.find((m) => m.id !== noBackupMember?.id) ??
    dataset.members[1] ??
    dataset.members[0];
  const pmCount = dataset.members.filter(
    (m) => m.approvalAuthority === "project_manager"
  ).length;

  // Intervention 1: Delegate pending approvals (starts off at baseline on workspace switch)
  const [delegateEnabled, setDelegateEnabled] = useState(false);
  const [delegateFrom, setDelegateFrom] = useState(founderMember?.id ?? "");
  const [delegateTo, setDelegateTo] = useState(
    pmCount >= 2 ? "all-pms" : fallbackPeer?.id ?? ""
  );
  const [delegateTier, setDelegateTier] = useState<"routine" | "all">(
    "routine"
  );

  // Intervention 2: Add backup approver / co-owner
  const [backupEnabled, setBackupEnabled] = useState(false);
  const [backupPrimary, setBackupPrimary] = useState(noBackupMember?.id ?? "");
  const [backupMember, setBackupMember] = useState(fallbackPeer?.id ?? "");

  // Intervention 3: Reassign critical upstream dependencies
  const [reassignEnabled, setReassignEnabled] = useState(false);
  const [reassignFrom, setReassignFrom] = useState(noBackupMember?.id ?? "");
  const [reassignTo, setReassignTo] = useState(fallbackPeer?.id ?? "");
  const [reassignCount, setReassignCount] = useState(2);
  const [showAssumptions, setShowAssumptions] = useState(false);

  const interventions = useMemo<SimulationIntervention[]>(() => {
    const list: SimulationIntervention[] = [];
    if (delegateEnabled) {
      list.push({
        id: "sim-delegate",
        type: "delegate_approvals",
        label:
          delegateTier === "routine"
            ? "Delegate routine approvals to Project Manager"
            : "Delegate all pending approvals",
        fromMemberId: delegateFrom,
        toMemberId: delegateTo,
        approvalTier: delegateTier,
      });
    }
    if (backupEnabled) {
      list.push({
        id: "sim-backup",
        type: "add_backup_approver",
        label: "Add backup approver / co-owner",
        memberId: backupPrimary,
        backupMemberId: backupMember,
      });
    }
    if (reassignEnabled) {
      list.push({
        id: "sim-reassign",
        type: "reassign_dependencies",
        label: "Reassign upstream dependencies",
        fromMemberId: reassignFrom,
        toMemberId: reassignTo,
        maxTasks: reassignCount,
      });
    }
    return list;
  }, [
    delegateEnabled,
    delegateFrom,
    delegateTo,
    delegateTier,
    backupEnabled,
    backupPrimary,
    backupMember,
    reassignEnabled,
    reassignFrom,
    reassignTo,
    reassignCount,
  ]);

  const comparison = useMemo(
    () => runWhatIfSimulation(dataset, interventions),
    [dataset, interventions]
  );

  const resetAll = () => {
    setDelegateEnabled(false);
    setBackupEnabled(false);
    setReassignEnabled(false);
  };

  const applyPreset = (
    preset: "delegate" | "backup" | "reassign" | "all"
  ) => {
    if (preset === "delegate") {
      setDelegateEnabled(true);
      setDelegateTier("routine");
      setBackupEnabled(false);
      setReassignEnabled(false);
    } else if (preset === "backup") {
      setDelegateEnabled(false);
      setBackupEnabled(true);
      setReassignEnabled(false);
    } else if (preset === "reassign") {
      setDelegateEnabled(false);
      setBackupEnabled(false);
      setReassignEnabled(true);
    } else {
      setDelegateEnabled(true);
      setDelegateTier("routine");
      setBackupEnabled(true);
      setReassignEnabled(true);
    }
  };

  const blockedTasksDelta = formatDelta(comparison.deltas.blockedTasks);
  const blockedHoursDelta = formatDelta(comparison.deltas.blockedHours, "h");
  const projectsDelta = formatDelta(comparison.deltas.affectedProjects);
  const exposureDelta = formatDelta(
    comparison.deltas.capacityExposurePct,
    "%"
  );

  return (
    <div className="space-y-7">
      {/* Interactive Scenario Controls */}
      <section className="rounded-[26px] border border-[#E6E0D5] bg-white p-5 shadow-[0_1px_3px_rgba(23,22,20,0.03)] sm:p-6">
        <div className="flex flex-wrap items-center justify-between gap-3 pb-4">
          <div>
            <h2 className="font-editorial text-2xl font-semibold text-[#171614]">
              Choose workflow changes to test
            </h2>
            <p className="mt-0.5 text-xs text-[#6A645C]">
              Every simulation runs on a safe copy of {dataset.agencyName} —
              baseline data is never modified.
            </p>
          </div>
          <button
            type="button"
            onClick={resetAll}
            className="rounded-full border border-[#DDD6C8] bg-[#FAF8F4] px-3.5 py-1.5 text-xs font-semibold text-[#171614] hover:bg-[#F0EBE1]"
          >
            Reset to baseline
          </button>
        </div>

        {/* 1-Click Quick Scenario Presets */}
        <div className="mb-4 flex flex-wrap items-center gap-2 rounded-2xl border border-[#EFEAE0] bg-[#FAF8F4] px-3.5 py-2.5">
          <span className="font-mono text-[10px] font-semibold uppercase tracking-[0.12em] text-[#6A645C]">
            Quick try:
          </span>
          <button
            type="button"
            onClick={() => applyPreset("delegate")}
            className={`rounded-full border px-3 py-1 text-xs font-semibold transition-colors ${
              delegateEnabled && !backupEnabled && !reassignEnabled
                ? "border-[#171614] bg-[#171614] text-[#FAF8F4]"
                : "border-[#DDD6C8] bg-white text-[#171614] hover:border-[#171614]"
            }`}
          >
            Delegate routine approvals
          </button>
          <button
            type="button"
            onClick={() => applyPreset("backup")}
            className={`rounded-full border px-3 py-1 text-xs font-semibold transition-colors ${
              !delegateEnabled && backupEnabled && !reassignEnabled
                ? "border-[#171614] bg-[#171614] text-[#FAF8F4]"
                : "border-[#DDD6C8] bg-white text-[#171614] hover:border-[#171614]"
            }`}
          >
            Add backup approver
          </button>
          <button
            type="button"
            onClick={() => applyPreset("reassign")}
            className={`rounded-full border px-3 py-1 text-xs font-semibold transition-colors ${
              !delegateEnabled && !backupEnabled && reassignEnabled
                ? "border-[#171614] bg-[#171614] text-[#FAF8F4]"
                : "border-[#DDD6C8] bg-white text-[#171614] hover:border-[#171614]"
            }`}
          >
            Rebalance tasks
          </button>
          <button
            type="button"
            onClick={() => applyPreset("all")}
            className={`rounded-full border px-3 py-1 text-xs font-semibold transition-colors ${
              delegateEnabled && backupEnabled && reassignEnabled
                ? "border-[#0E5E6F] bg-[#0E5E6F] text-white"
                : "border-[#B9D8DF] bg-[#EFF7F9] text-[#0E5E6F] hover:bg-[#0E5E6F] hover:text-white"
            }`}
          >
            Apply all 3 fixes
          </button>
        </div>

        {interventions.length === 0 ? (
          <p className="mb-4 rounded-xl border border-dashed border-[#D8D0C0] bg-[#FAF8F4]/70 px-3.5 py-2 text-xs text-[#5E584F]">
            Pick any <strong className="font-semibold text-[#171614]">Quick try</strong> button above or check a box below to preview how many blocked hours disappear.
          </p>
        ) : null}

        <div className="grid grid-cols-1 gap-4 lg:grid-cols-3">
          {/* Card 1: Delegate Approvals */}
          <div
            className={`rounded-2xl border p-4 transition-colors ${
              delegateEnabled
                ? "border-[#171614] bg-[#FAF8F4]"
                : "border-[#E6E0D5] bg-white"
            }`}
          >
            <label className="flex cursor-pointer items-start justify-between gap-3">
              <div>
                <p className="text-sm font-semibold text-[#171614]">
                  1. Delegate pending approvals
                </p>
                <p className="mt-0.5 text-xs text-[#6A645C]">
                  Route routine or pending approvals to another manager.
                </p>
              </div>
              <input
                type="checkbox"
                checked={delegateEnabled}
                onChange={(e) => setDelegateEnabled(e.target.checked)}
                className="mt-1 h-4 w-4 accent-[#171614]"
              />
            </label>

            <div className="mt-4 space-y-2.5 text-xs">
              <div>
                <label
                  htmlFor="sim-del-from"
                  className="mb-1 block font-medium text-[#5E584F]"
                >
                  From approver
                </label>
                <select
                  id="sim-del-from"
                  value={delegateFrom}
                  onChange={(e) => setDelegateFrom(e.target.value)}
                  className="w-full rounded-xl border border-[#DDD6C8] bg-white px-2.5 py-1.5 text-xs text-[#171614]"
                >
                  {dataset.members.map((m) => (
                    <option key={m.id} value={m.id}>
                      {m.name} ({m.role})
                    </option>
                  ))}
                </select>
              </div>

              <div>
                <label
                  htmlFor="sim-del-to"
                  className="mb-1 block font-medium text-[#5E584F]"
                >
                  Delegate to
                </label>
                <select
                  id="sim-del-to"
                  value={delegateTo}
                  onChange={(e) => setDelegateTo(e.target.value)}
                  className="w-full rounded-xl border border-[#DDD6C8] bg-white px-2.5 py-1.5 text-xs text-[#171614]"
                >
                  {pmCount >= 2 ? (
                    <option value="all-pms">
                      Distribute evenly across all {pmCount} Project Managers
                    </option>
                  ) : null}
                  {dataset.members.map((m) => (
                    <option key={m.id} value={m.id}>
                      {m.name} ({m.role})
                    </option>
                  ))}
                </select>
              </div>

              <div>
                <label
                  htmlFor="sim-del-tier"
                  className="mb-1 block font-medium text-[#5E584F]"
                >
                  Approval scope
                </label>
                <select
                  id="sim-del-tier"
                  value={delegateTier}
                  onChange={(e) =>
                    setDelegateTier(e.target.value as "routine" | "all")
                  }
                  className="w-full rounded-xl border border-[#DDD6C8] bg-white px-2.5 py-1.5 text-xs text-[#171614]"
                >
                  <option value="routine">Routine approvals only</option>
                  <option value="all">All pending approvals</option>
                </select>
              </div>
            </div>
          </div>

          {/* Card 2: Add Backup Approver */}
          <div
            className={`rounded-2xl border p-4 transition-colors ${
              backupEnabled
                ? "border-[#171614] bg-[#FAF8F4]"
                : "border-[#E6E0D5] bg-white"
            }`}
          >
            <label className="flex cursor-pointer items-start justify-between gap-3">
              <div>
                <p className="text-sm font-semibold text-[#171614]">
                  2. Add a backup approver
                </p>
                <p className="mt-0.5 text-xs text-[#6A645C]">
                  Remove single-point-of-failure risk and share queue load.
                </p>
              </div>
              <input
                type="checkbox"
                checked={backupEnabled}
                onChange={(e) => setBackupEnabled(e.target.checked)}
                className="mt-1 h-4 w-4 accent-[#171614]"
              />
            </label>

            <div className="mt-4 space-y-2.5 text-xs">
              <div>
                <label
                  htmlFor="sim-bak-primary"
                  className="mb-1 block font-medium text-[#5E584F]"
                >
                  Role needing backup
                </label>
                <select
                  id="sim-bak-primary"
                  value={backupPrimary}
                  onChange={(e) => setBackupPrimary(e.target.value)}
                  className="w-full rounded-xl border border-[#DDD6C8] bg-white px-2.5 py-1.5 text-xs text-[#171614]"
                >
                  {dataset.members.map((m) => (
                    <option key={m.id} value={m.id}>
                      {m.name} ({m.role})
                    </option>
                  ))}
                </select>
              </div>

              <div>
                <label
                  htmlFor="sim-bak-member"
                  className="mb-1 block font-medium text-[#5E584F]"
                >
                  Assign backup
                </label>
                <select
                  id="sim-bak-member"
                  value={backupMember}
                  onChange={(e) => setBackupMember(e.target.value)}
                  className="w-full rounded-xl border border-[#DDD6C8] bg-white px-2.5 py-1.5 text-xs text-[#171614]"
                >
                  {dataset.members.map((m) => (
                    <option key={m.id} value={m.id}>
                      {m.name} ({m.role})
                    </option>
                  ))}
                </select>
              </div>
            </div>
          </div>

          {/* Card 3: Reassign Critical Dependencies */}
          <div
            className={`rounded-2xl border p-4 transition-colors ${
              reassignEnabled
                ? "border-[#171614] bg-[#FAF8F4]"
                : "border-[#E6E0D5] bg-white"
            }`}
          >
            <label className="flex cursor-pointer items-start justify-between gap-3">
              <div>
                <p className="text-sm font-semibold text-[#171614]">
                  3. Reassign dependencies
                </p>
                <p className="mt-0.5 text-xs text-[#6A645C]">
                  Move upstream hub tasks to a peer (watches for new hubs).
                </p>
              </div>
              <input
                type="checkbox"
                checked={reassignEnabled}
                onChange={(e) => setReassignEnabled(e.target.checked)}
                className="mt-1 h-4 w-4 accent-[#171614]"
              />
            </label>

            <div className="mt-4 space-y-2.5 text-xs">
              <div>
                <label
                  htmlFor="sim-rea-from"
                  className="mb-1 block font-medium text-[#5E584F]"
                >
                  From upstream owner
                </label>
                <select
                  id="sim-rea-from"
                  value={reassignFrom}
                  onChange={(e) => setReassignFrom(e.target.value)}
                  className="w-full rounded-xl border border-[#DDD6C8] bg-white px-2.5 py-1.5 text-xs text-[#171614]"
                >
                  {dataset.members.map((m) => (
                    <option key={m.id} value={m.id}>
                      {m.name} ({m.role})
                    </option>
                  ))}
                </select>
              </div>

              <div>
                <label
                  htmlFor="sim-rea-to"
                  className="mb-1 block font-medium text-[#5E584F]"
                >
                  Reassign to
                </label>
                <select
                  id="sim-rea-to"
                  value={reassignTo}
                  onChange={(e) => setReassignTo(e.target.value)}
                  className="w-full rounded-xl border border-[#DDD6C8] bg-white px-2.5 py-1.5 text-xs text-[#171614]"
                >
                  {dataset.members.map((m) => (
                    <option key={m.id} value={m.id}>
                      {m.name} ({m.role})
                    </option>
                  ))}
                </select>
              </div>

              <div>
                <label
                  htmlFor="sim-rea-count"
                  className="mb-1 flex items-center justify-between font-medium text-[#5E584F]"
                >
                  <span>Upstream tasks to move</span>
                  <span className="font-mono font-semibold text-[#171614]">
                    {reassignCount}
                  </span>
                </label>
                <input
                  id="sim-rea-count"
                  type="range"
                  min={1}
                  max={4}
                  value={reassignCount}
                  onChange={(e) => setReassignCount(Number(e.target.value))}
                  className="w-full accent-[#171614]"
                />
              </div>
            </div>
          </div>
        </div>
      </section>

      {/* Before vs After Impact Comparison */}
      <section
        aria-labelledby="comparison-heading"
        aria-live="polite"
        className="space-y-4"
      >
        <div className="flex flex-wrap items-center justify-between gap-2">
          <h2
            id="comparison-heading"
            className="font-editorial text-2xl font-semibold text-[#171614]"
          >
            Before vs. After Comparison
          </h2>
          <BrandPaletteDots variant="radiance" />
        </div>

        <div className="grid grid-cols-1 gap-4 sm:grid-cols-2 lg:grid-cols-5">
          {[
            {
              label: "Blocked Tasks",
              baseline: `${comparison.baseline.impact.totalBlockedTasks}`,
              simulated: `${comparison.simulated.impact.totalBlockedTasks}`,
              delta: blockedTasksDelta,
            },
            {
              label: "Blocked Hours (Unique)",
              baseline: `${comparison.baseline.impact.totalBlockedHours}h`,
              simulated: `${comparison.simulated.impact.totalBlockedHours}h`,
              delta: blockedHoursDelta,
            },
            {
              label: "Affected Projects",
              baseline: `${comparison.baseline.impact.affectedProjects} / ${comparison.baseline.impact.totalProjects}`,
              simulated: `${comparison.simulated.impact.affectedProjects} / ${comparison.simulated.impact.totalProjects}`,
              delta: projectsDelta,
            },
            {
              label: "Tasks at Risk (No Backup)",
              baseline: `${comparison.tasksAtRiskBefore}`,
              simulated: `${comparison.tasksAtRiskAfter}`,
              delta: formatDelta(
                comparison.tasksAtRiskAfter - comparison.tasksAtRiskBefore
              ),
            },
            {
              label: "Capacity Exposure",
              baseline: `${comparison.baseline.impact.capacityExposurePct}%`,
              simulated: `${comparison.simulated.impact.capacityExposurePct}%`,
              delta: exposureDelta,
            },
          ].map((item) => (
            <div
              key={item.label}
              className="relative overflow-hidden rounded-[22px] border border-[#E6E0D5] bg-white p-5"
            >
              <BrandAuraBackdrop
                variant="radiance"
                opacity={0.1}
                className="h-24"
              />
              <div className="relative z-10">
                <p className="text-xs font-medium text-[#575148]">
                  {item.label}
                </p>
                <div className="mt-3 flex items-baseline gap-2">
                  <span className="font-editorial text-3xl font-semibold tabular-nums text-[#171614]">
                    {item.simulated}
                  </span>
                  <span className="text-xs text-[#8A8276] line-through tabular-nums">
                    {item.baseline}
                  </span>
                </div>
                <span
                  className={`mt-3 inline-flex rounded-full border px-2.5 py-0.5 font-mono text-[11px] font-semibold ${item.delta.tone}`}
                >
                  {item.delta.text}
                </span>
              </div>
            </div>
          ))}
        </div>
      </section>

      {/* Why Each Result Changed (Compact + Expandable Assumptions) */}
      <section className="rounded-[20px] border border-[#D4E6DF] bg-[#F1F8F5] px-4 py-3.5">
        <div className="flex flex-wrap items-center justify-between gap-2">
          <div className="flex items-center gap-2 text-xs font-semibold text-[#103D33]">
            <ShieldCheckIcon className="h-4 w-4 text-[#0E5E6F]" />
            <span>
              {comparison.changeExplanations.length === 0
                ? "Toggle a scenario above to compare baseline vs. simulated results."
                : `${comparison.changeExplanations.length} active change${comparison.changeExplanations.length === 1 ? "" : "s"} applied to cloned data`}
            </span>
          </div>
          {comparison.changeExplanations.length > 0 ? (
            <button
              type="button"
              onClick={() => setShowAssumptions((prev) => !prev)}
              aria-expanded={showAssumptions}
              className="inline-flex items-center gap-1 text-xs font-semibold text-[#0E5E6F] hover:text-[#103D33]"
            >
              <span>
                {showAssumptions ? "Hide assumptions" : "View assumptions"}
              </span>
              <ChevronDownIcon
                className={`h-3.5 w-3.5 transition-transform ${
                  showAssumptions ? "rotate-180" : ""
                }`}
              />
            </button>
          ) : null}
        </div>

        {comparison.changeExplanations.length > 0 ? (
          <ul className="mt-2.5 space-y-1.5 text-xs text-[#144B3F]">
            {comparison.changeExplanations.map((exp) => (
              <li
                key={exp.interventionId}
                className="rounded-xl border border-[#D4E6DF] bg-white/80 px-3 py-2"
              >
                <p className="font-semibold text-[#103D33]">{exp.summary}</p>
                {showAssumptions ? (
                  <p className="mt-1 text-[11px] text-[#1E5649]">
                    <strong>Assumption:</strong> {exp.assumptionNote}
                  </p>
                ) : null}
              </li>
            ))}
          </ul>
        ) : null}
      </section>

      {/* Bottleneck Diff Columns */}
      <section className="grid grid-cols-1 gap-4 lg:grid-cols-3">
        <FindingMiniList
          title="Bottlenecks Resolved"
          emptyLabel="No bottlenecks fully resolved by the current selection yet."
          findings={comparison.resolvedFindings}
          accentClass="border-[#C2DFD5] bg-[#EDF7F3] text-[#115E4D]"
        />
        <FindingMiniList
          title="Bottlenecks Remaining"
          emptyLabel="All detected bottlenecks have been resolved."
          findings={comparison.remainingFindings}
          accentClass="border-[#E9D7B0] bg-[#FDF6E7] text-[#855A10]"
        />
        <FindingMiniList
          title="Newly Introduced"
          emptyLabel="No new bottlenecks were created by these changes."
          findings={comparison.newlyIntroducedFindings}
          accentClass="border-[#F1C9C0] bg-[#FDF1EE] text-[#A52E18]"
        />
      </section>
    </div>
  );
}
