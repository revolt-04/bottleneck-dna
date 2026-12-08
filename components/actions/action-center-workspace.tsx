"use client";

import Link from "next/link";
import { useMemo, useState, useSyncExternalStore } from "react";
import { BrandPaletteDots } from "@/components/ui/brand-aura";
import { ChevronDownIcon, ShieldCheckIcon } from "@/components/ui/icons";
import type {
  ActionItem,
  ActionPriority,
  ActionStatus,
} from "@/lib/intelligence/actions";
import type { FindingSeverity } from "@/lib/intelligence/types";

const STORAGE_KEY = "bottleneck_dna_action_states_v1";
const STORAGE_EVENT = "bottleneck-dna-actions-updated";

function subscribeToActionStore(callback: () => void): () => void {
  window.addEventListener("storage", callback);
  window.addEventListener(STORAGE_EVENT, callback);
  return () => {
    window.removeEventListener("storage", callback);
    window.removeEventListener(STORAGE_EVENT, callback);
  };
}

function getClientSnapshot(): string {
  try {
    return window.localStorage.getItem(STORAGE_KEY) ?? "{}";
  } catch {
    return "{}";
  }
}

function getServerSnapshot(): string {
  return "{}";
}

const SEVERITY_BADGE: Record<FindingSeverity, string> = {
  critical: "border-[#F1C9C0] bg-[#FDF1EE] text-[#A52E18]",
  high: "border-[#E9D7B0] bg-[#FDF6E7] text-[#855A10]",
  medium: "border-[#C7D7F5] bg-[#EFF4FD] text-[#1B4FD8]",
  low: "border-[#C2DFD5] bg-[#EDF7F3] text-[#115E4D]",
};

const STATUS_BADGE: Record<ActionStatus, string> = {
  open: "border-[#DFD8CA] bg-[#F4F0E8] text-[#5E584F]",
  planned: "border-[#C7D7F5] bg-[#EFF4FD] text-[#1B4FD8]",
  completed: "border-[#C2DFD5] bg-[#EDF7F3] text-[#115E4D]",
  dismissed: "border-[#E6E0D5] bg-[#FAF8F4] text-[#8A8276]",
};

interface ActionCenterWorkspaceProps {
  actions: readonly ActionItem[];
  deduplicatedBlockedHours: number;
}

export function ActionCenterWorkspace({
  actions,
  deduplicatedBlockedHours,
}: ActionCenterWorkspaceProps) {
  const rawStored = useSyncExternalStore(
    subscribeToActionStore,
    getClientSnapshot,
    getServerSnapshot
  );

  const statuses = useMemo<Record<string, ActionStatus>>(() => {
    try {
      const parsed = JSON.parse(rawStored) as Record<string, ActionStatus>;
      return parsed && typeof parsed === "object" ? parsed : {};
    } catch {
      return {};
    }
  }, [rawStored]);

  const [statusFilter, setStatusFilter] = useState<"all" | ActionStatus>("all");
  const [priorityFilter, setPriorityFilter] = useState<"all" | ActionPriority>(
    "all"
  );
  const [expandedEvidenceIds, setExpandedEvidenceIds] = useState<
    Record<string, boolean>
  >({});
  const [confirmDismissId, setConfirmDismissId] = useState<string | null>(null);
  const [confirmResetAll, setConfirmResetAll] = useState(false);

  const updateActionStatus = (actionId: string, nextStatus: ActionStatus) => {
    const updated = { ...statuses, [actionId]: nextStatus };
    try {
      window.localStorage.setItem(STORAGE_KEY, JSON.stringify(updated));
      window.dispatchEvent(new Event(STORAGE_EVENT));
    } catch {
      // Ignore storage write errors in restricted browser modes
    }
    setConfirmDismissId(null);
  };

  const resetAllStatuses = () => {
    try {
      window.localStorage.removeItem(STORAGE_KEY);
      window.dispatchEvent(new Event(STORAGE_EVENT));
    } catch {
      // Ignore storage errors
    }
    setConfirmResetAll(false);
  };

  const getStatus = (actionId: string): ActionStatus =>
    statuses[actionId] ?? "open";

  const counts = useMemo(() => {
    const summary: Record<ActionStatus, number> = {
      open: 0,
      planned: 0,
      completed: 0,
      dismissed: 0,
    };
    for (const action of actions) {
      summary[getStatus(action.id)] += 1;
    }
    return summary;
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [actions, statuses]);

  const filteredActions = useMemo(() => {
    return actions.filter((action) => {
      const currentStatus = statuses[action.id] ?? "open";
      if (statusFilter !== "all" && currentStatus !== statusFilter) return false;
      if (priorityFilter !== "all" && action.priority !== priorityFilter) {
        return false;
      }
      return true;
    });
  }, [actions, statuses, statusFilter, priorityFilter]);

  return (
    <div className="space-y-6">
      {/* Honest Local Planning Scope Notice */}
      <div
        role="note"
        className="flex flex-col gap-2 rounded-2xl border border-[#E9D7B0] bg-[#FDF6E7] px-4 py-3 text-xs text-[#7A5411] sm:flex-row sm:items-center sm:justify-between"
      >
        <p className="leading-relaxed">
          <strong className="font-semibold">Local planning state:</strong>{" "}
          Marking recommendations as Planned, Completed, or Dismissed is saved
          locally in this browser for tracking and does not alter live agency
          operations or underlying task records.
        </p>
        {Object.keys(statuses).length > 0 ? (
          confirmResetAll ? (
            <div className="flex shrink-0 items-center gap-2">
              <span className="font-semibold">Reset all statuses?</span>
              <button
                type="button"
                onClick={resetAllStatuses}
                className="rounded-full bg-[#A52E18] px-3 py-1 text-[11px] font-semibold text-white hover:opacity-90"
              >
                Confirm reset
              </button>
              <button
                type="button"
                onClick={() => setConfirmResetAll(false)}
                className="rounded-full border border-[#D8C59B] bg-white px-3 py-1 text-[11px] font-semibold text-[#171614]"
              >
                Cancel
              </button>
            </div>
          ) : (
            <button
              type="button"
              onClick={() => setConfirmResetAll(true)}
              className="shrink-0 rounded-full border border-[#D8C59B] bg-white px-3 py-1 text-[11px] font-semibold text-[#171614] hover:bg-[#FAF8F4]"
            >
              Reset all statuses
            </button>
          )
        ) : null}
      </div>

      {/* Summary Cards */}
      <dl className="grid grid-cols-2 gap-3 lg:grid-cols-5">
        <div className="rounded-[20px] border border-[#E6E0D5] bg-white p-4">
          <dt className="text-xs font-medium text-[#7A7368]">Open Actions</dt>
          <dd className="font-editorial mt-1 text-3xl font-semibold tabular-nums text-[#171614]">
            {counts.open}
          </dd>
        </div>
        <div className="rounded-[20px] border border-[#E6E0D5] bg-white p-4">
          <dt className="text-xs font-medium text-[#7A7368]">Planned</dt>
          <dd className="font-editorial mt-1 text-3xl font-semibold tabular-nums text-[#1B4FD8]">
            {counts.planned}
          </dd>
        </div>
        <div className="rounded-[20px] border border-[#E6E0D5] bg-white p-4">
          <dt className="text-xs font-medium text-[#7A7368]">Completed</dt>
          <dd className="font-editorial mt-1 text-3xl font-semibold tabular-nums text-[#115E4D]">
            {counts.completed}
          </dd>
        </div>
        <div className="rounded-[20px] border border-[#E6E0D5] bg-white p-4">
          <dt className="text-xs font-medium text-[#7A7368]">Dismissed</dt>
          <dd className="font-editorial mt-1 text-3xl font-semibold tabular-nums text-[#8A8276]">
            {counts.dismissed}
          </dd>
        </div>
        <div className="col-span-2 rounded-[20px] border border-[#E6E0D5] bg-white p-4 lg:col-span-1">
          <dt className="text-xs font-medium text-[#7A7368]">
            Total Unique Exposure
          </dt>
          <dd className="font-editorial mt-1 text-3xl font-semibold tabular-nums text-[#171614]">
            {deduplicatedBlockedHours}h
          </dd>
        </div>
      </dl>

      {/* Filter Bar */}
      <div className="flex flex-col gap-3 rounded-[22px] border border-[#E6E0D5] bg-white p-4 sm:flex-row sm:items-center sm:justify-between">
        <div className="flex flex-wrap items-center gap-2">
          <span className="font-mono text-[10px] font-semibold uppercase tracking-[0.12em] text-[#7A7368]">
            Status
          </span>
          {(["all", "open", "planned", "completed", "dismissed"] as const).map(
            (st) => (
              <button
                key={st}
                type="button"
                onClick={() => setStatusFilter(st)}
                className={`rounded-full border px-3 py-1 text-xs font-semibold capitalize transition-colors ${
                  statusFilter === st
                    ? "border-[#171614] bg-[#171614] text-[#FAF8F4]"
                    : "border-[#E6E0D5] bg-[#FAF8F4] text-[#5E584F] hover:bg-[#F0EBE1]"
                }`}
              >
                {st} {st === "all" ? `(${actions.length})` : `(${counts[st]})`}
              </button>
            )
          )}
        </div>

        <div className="flex flex-wrap items-center gap-2">
          <label
            htmlFor="action-priority-filter"
            className="font-mono text-[10px] font-semibold uppercase tracking-[0.12em] text-[#7A7368]"
          >
            Priority
          </label>
          <select
            id="action-priority-filter"
            value={priorityFilter}
            onChange={(e) =>
              setPriorityFilter(e.target.value as "all" | ActionPriority)
            }
            className="rounded-xl border border-[#DDD6C8] bg-[#FAF8F4] px-3 py-1.5 text-xs text-[#171614]"
          >
            <option value="all">All priorities</option>
            <option value="P1">P1 — Immediate</option>
            <option value="P2">P2 — This Sprint</option>
            <option value="P3">P3 — Planned</option>
            <option value="P4">P4 — Monitor</option>
          </select>
        </div>
      </div>

      {/* Action Cards */}
      {filteredActions.length === 0 ? (
        <div className="rounded-[24px] border border-dashed border-[#DDD6C8] bg-white p-10 text-center text-sm text-[#6A645C]">
          No recommendations match the selected status and priority filters.
        </div>
      ) : (
        <div className="space-y-4">
          {filteredActions.map((action) => {
            const currentStatus = getStatus(action.id);
            const showEvidence = Boolean(expandedEvidenceIds[action.id]);
            const isDismissed = currentStatus === "dismissed";

            return (
              <article
                key={action.id}
                className={`rounded-[24px] border border-[#E6E0D5] bg-white p-5 shadow-[0_1px_3px_rgba(23,22,20,0.03)] transition-opacity sm:p-6 ${
                  isDismissed ? "opacity-65" : ""
                }`}
              >
                {/* Top Metadata Row */}
                <div className="flex flex-wrap items-center justify-between gap-2.5">
                  <div className="flex flex-wrap items-center gap-2">
                    <span className="rounded-full bg-[#171614] px-2.5 py-0.5 font-mono text-[11px] font-semibold text-[#FAF8F4]">
                      {action.priorityLabel}
                    </span>
                    <span
                      className={`rounded-full border px-2.5 py-0.5 text-xs font-semibold capitalize ${
                        SEVERITY_BADGE[action.severity]
                      }`}
                    >
                      {action.severity}
                    </span>
                    <span className="font-mono text-[11px] text-[#7A7368]">
                      {action.ruleId}
                    </span>
                  </div>

                  <div className="flex items-center gap-2">
                    <BrandPaletteDots variant="radiance" />
                    <span
                      className={`rounded-full border px-2.5 py-0.5 text-xs font-semibold capitalize ${
                        STATUS_BADGE[currentStatus]
                      }`}
                    >
                      {currentStatus}
                    </span>
                  </div>
                </div>

                {/* Title & Related Bottleneck */}
                <h2 className="font-editorial mt-3 text-xl font-semibold text-[#171614] sm:text-2xl">
                  {action.title}
                </h2>
                <p className="mt-1 text-xs text-[#6A645C]">
                  Related bottleneck:{" "}
                  <strong className="text-[#171614]">
                    {action.relatedFindingTitle}
                  </strong>{" "}
                  ({action.blockedHoursImpact}h scope ·{" "}
                  {action.blockedTasksImpact} stalled tasks)
                </p>

                {/* Core Intervention Details */}
                <div className="mt-4 grid grid-cols-1 gap-3 lg:grid-cols-3">
                  <div className="rounded-2xl border border-[#D4E6DF] bg-[#F1F8F5] p-3.5 text-xs leading-relaxed text-[#144B3F]">
                    <p className="font-mono text-[10px] font-semibold uppercase tracking-wider text-[#0E5E6F]">
                      Recommended Intervention
                    </p>
                    <p className="mt-1 font-medium text-[#103D33]">
                      {action.recommendedIntervention}
                    </p>
                  </div>

                  <div className="rounded-2xl border border-[#EAE4D8] bg-[#FAF8F4] p-3.5 text-xs leading-relaxed text-[#4C463E]">
                    <p className="font-mono text-[10px] font-semibold uppercase tracking-wider text-[#7A7368]">
                      Reason
                    </p>
                    <p className="mt-1">{action.reason}</p>
                  </div>

                  <div className="rounded-2xl border border-[#EAE4D8] bg-[#FAF8F4] p-3.5 text-xs leading-relaxed text-[#4C463E]">
                    <p className="font-mono text-[10px] font-semibold uppercase tracking-wider text-[#7A7368]">
                      Expected Operational Effect
                    </p>
                    <p className="mt-1">{action.expectedEffect}</p>
                  </div>
                </div>

                {/* Affected Roles & Projects */}
                <div className="mt-3.5 flex flex-wrap items-center gap-2 text-xs">
                  {action.affectedEmployees.map((emp) => (
                    <span
                      key={emp.id}
                      className="rounded-full border border-[#DFD8CA] bg-[#F4F0E8] px-3 py-1 font-medium text-[#171614]"
                    >
                      {emp.name} ({emp.role})
                    </span>
                  ))}
                  {action.affectedProjects.map((proj) => (
                    <span
                      key={proj.id}
                      className="rounded-full border border-[#E6E0D5] bg-white px-2.5 py-1 text-[#5E584F]"
                    >
                      {proj.name}
                    </span>
                  ))}
                </div>

                {/* Expandable Supporting Evidence & Assumptions */}
                <div className="mt-4 rounded-2xl border border-[#E8E2D6] bg-[#F7F4EE]">
                  <button
                    type="button"
                    onClick={() =>
                      setExpandedEvidenceIds((prev) => ({
                        ...prev,
                        [action.id]: !prev[action.id],
                      }))
                    }
                    aria-expanded={showEvidence}
                    className="flex w-full items-center justify-between px-4 py-2.5 text-left text-xs font-semibold text-[#171614]"
                  >
                    <span className="inline-flex items-center gap-1.5">
                      <ShieldCheckIcon className="h-3.5 w-3.5 text-[#0E5E6F]" />
                      Inspect Supporting Evidence &amp; Assumptions (
                      {action.supportingEvidence.length})
                    </span>
                    <ChevronDownIcon
                      className={`h-4 w-4 text-[#6A645C] transition-transform ${
                        showEvidence ? "rotate-180" : ""
                      }`}
                    />
                  </button>

                  {showEvidence ? (
                    <div className="grid grid-cols-1 gap-4 border-t border-[#E6E0D5] px-4 py-3.5 text-xs md:grid-cols-2">
                      <div>
                        <p className="font-mono text-[10px] font-semibold uppercase tracking-wider text-[#7A7368]">
                          Supporting Evidence
                        </p>
                        <ul className="mt-1.5 list-disc space-y-1 pl-4 text-[#2E2B27]">
                          {action.supportingEvidence.map((item) => (
                            <li key={item}>{item}</li>
                          ))}
                        </ul>
                      </div>
                      <div>
                        <p className="font-mono text-[10px] font-semibold uppercase tracking-wider text-[#7A7368]">
                          Assumptions
                        </p>
                        <ul className="mt-1.5 list-disc space-y-1 pl-4 text-[#5E584F]">
                          {action.assumptions.map((item) => (
                            <li key={item}>{item}</li>
                          ))}
                        </ul>
                      </div>
                    </div>
                  ) : null}
                </div>

                {/* Action Management Controls & Deep Links */}
                <div className="mt-4 flex flex-wrap items-center justify-between gap-3 border-t border-[#EFEAE0] pt-4">
                  <div className="flex flex-wrap items-center gap-2">
                    <button
                      type="button"
                      onClick={() =>
                        updateActionStatus(
                          action.id,
                          currentStatus === "planned" ? "open" : "planned"
                        )
                      }
                      className={`rounded-full border px-3 py-1.5 text-xs font-semibold transition-colors ${
                        currentStatus === "planned"
                          ? "border-[#1B4FD8] bg-[#1B4FD8] text-white"
                          : "border-[#DDD6C8] bg-white text-[#171614] hover:bg-[#F4F0E8]"
                      }`}
                    >
                      {currentStatus === "planned"
                        ? "Planned ✓"
                        : "Mark Planned"}
                    </button>

                    <button
                      type="button"
                      onClick={() =>
                        updateActionStatus(
                          action.id,
                          currentStatus === "completed" ? "open" : "completed"
                        )
                      }
                      className={`rounded-full border px-3 py-1.5 text-xs font-semibold transition-colors ${
                        currentStatus === "completed"
                          ? "border-[#115E4D] bg-[#115E4D] text-white"
                          : "border-[#DDD6C8] bg-white text-[#171614] hover:bg-[#F4F0E8]"
                      }`}
                    >
                      {currentStatus === "completed"
                        ? "Completed ✓"
                        : "Mark Completed"}
                    </button>

                    {currentStatus === "dismissed" ? (
                      <button
                        type="button"
                        onClick={() => updateActionStatus(action.id, "open")}
                        className="rounded-full border border-[#DDD6C8] bg-[#FAF8F4] px-3 py-1.5 text-xs font-semibold text-[#171614] hover:bg-[#EFEAE0]"
                      >
                        Restore
                      </button>
                    ) : confirmDismissId === action.id ? (
                      <div className="inline-flex items-center gap-1.5 rounded-full border border-[#F1C9C0] bg-[#FDF1EE] px-2.5 py-1 text-xs">
                        <span className="font-semibold text-[#A52E18]">
                          Dismiss action?
                        </span>
                        <button
                          type="button"
                          onClick={() =>
                            updateActionStatus(action.id, "dismissed")
                          }
                          className="rounded-full bg-[#A52E18] px-2.5 py-0.5 text-[11px] font-semibold text-white"
                        >
                          Confirm
                        </button>
                        <button
                          type="button"
                          onClick={() => setConfirmDismissId(null)}
                          className="rounded-full bg-white px-2 py-0.5 text-[11px] font-semibold text-[#171614]"
                        >
                          Cancel
                        </button>
                      </div>
                    ) : (
                      <button
                        type="button"
                        onClick={() => setConfirmDismissId(action.id)}
                        className="rounded-full border border-transparent px-3 py-1.5 text-xs font-semibold text-[#7A7368] hover:border-[#F1C9C0] hover:bg-[#FDF1EE] hover:text-[#A52E18]"
                      >
                        Dismiss
                      </button>
                    )}
                  </div>

                  <div className="flex flex-wrap items-center gap-2 text-xs">
                    <Link
                      href="/intelligence"
                      className="font-semibold text-[#171614] underline underline-offset-4 hover:text-[#0E5E6F]"
                    >
                      View Finding
                    </Link>
                    <span className="text-[#CFC7B9]">·</span>
                    <Link
                      href="/dependency-map"
                      className="font-semibold text-[#171614] underline underline-offset-4 hover:text-[#0E5E6F]"
                    >
                      Dependency Map
                    </Link>
                    <span className="text-[#CFC7B9]">·</span>
                    <Link
                      href="/simulator"
                      className="font-semibold text-[#0E5E6F] underline underline-offset-4 hover:text-[#171614]"
                    >
                      Simulate Impact
                    </Link>
                  </div>
                </div>
              </article>
            );
          })}
        </div>
      )}
    </div>
  );
}
