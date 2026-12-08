"use client";

import Link from "next/link";
import { useMemo, useState, useSyncExternalStore } from "react";
import { ChevronDownIcon } from "@/components/ui/icons";
import { useWorkspace } from "@/components/workspace/workspace-provider";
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
  const { buildWorkspaceHref } = useWorkspace();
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
  const [expandedIds, setExpandedIds] = useState<Record<string, boolean>>({});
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
    <div className="space-y-5">
      {/* Concise Local State Notice */}
      <div
        role="note"
        className="flex flex-wrap items-center justify-between gap-2 rounded-2xl border border-[#E9D7B0] bg-[#FDF6E7] px-4 py-2.5 text-xs text-[#7A5411]"
      >
        <p>
          Statuses are saved locally in this browser for planning only and do
          not alter live operations.
        </p>
        {Object.keys(statuses).length > 0 ? (
          confirmResetAll ? (
            <div className="flex shrink-0 items-center gap-2">
              <span className="font-semibold">Reset all?</span>
              <button
                type="button"
                onClick={resetAllStatuses}
                className="rounded-full bg-[#A52E18] px-2.5 py-0.5 text-[11px] font-semibold text-white"
              >
                Confirm
              </button>
              <button
                type="button"
                onClick={() => setConfirmResetAll(false)}
                className="rounded-full border border-[#D8C59B] bg-white px-2.5 py-0.5 text-[11px] font-semibold text-[#171614]"
              >
                Cancel
              </button>
            </div>
          ) : (
            <button
              type="button"
              onClick={() => setConfirmResetAll(true)}
              className="shrink-0 rounded-full border border-[#D8C59B] bg-white px-2.5 py-0.5 text-[11px] font-semibold text-[#171614] hover:bg-[#FAF8F4]"
            >
              Reset statuses
            </button>
          )
        ) : null}
      </div>

      {/* Compact Summary Strip */}
      <dl className="grid grid-cols-2 gap-3 lg:grid-cols-5">
        <div className="rounded-[18px] border border-[#E6E0D5] bg-white px-4 py-3">
          <dt className="text-[11px] font-medium text-[#7A7368]">Open</dt>
          <dd className="font-editorial mt-0.5 text-2xl font-semibold tabular-nums text-[#171614]">
            {counts.open}
          </dd>
        </div>
        <div className="rounded-[18px] border border-[#E6E0D5] bg-white px-4 py-3">
          <dt className="text-[11px] font-medium text-[#7A7368]">Planned</dt>
          <dd className="font-editorial mt-0.5 text-2xl font-semibold tabular-nums text-[#1B4FD8]">
            {counts.planned}
          </dd>
        </div>
        <div className="rounded-[18px] border border-[#E6E0D5] bg-white px-4 py-3">
          <dt className="text-[11px] font-medium text-[#7A7368]">Completed</dt>
          <dd className="font-editorial mt-0.5 text-2xl font-semibold tabular-nums text-[#115E4D]">
            {counts.completed}
          </dd>
        </div>
        <div className="rounded-[18px] border border-[#E6E0D5] bg-white px-4 py-3">
          <dt className="text-[11px] font-medium text-[#7A7368]">Dismissed</dt>
          <dd className="font-editorial mt-0.5 text-2xl font-semibold tabular-nums text-[#8A8276]">
            {counts.dismissed}
          </dd>
        </div>
        <div className="col-span-2 rounded-[18px] border border-[#E6E0D5] bg-white px-4 py-3 lg:col-span-1">
          <dt className="text-[11px] font-medium text-[#7A7368]">
            Unique Exposure
          </dt>
          <dd className="font-editorial mt-0.5 text-2xl font-semibold tabular-nums text-[#171614]">
            {deduplicatedBlockedHours}h
          </dd>
        </div>
      </dl>

      {/* Compact Filter Bar */}
      <div className="flex flex-col gap-2.5 rounded-[20px] border border-[#E6E0D5] bg-white p-3.5 sm:flex-row sm:items-center sm:justify-between">
        <div className="flex flex-wrap items-center gap-1.5">
          {(["all", "open", "planned", "completed", "dismissed"] as const).map(
            (st) => (
              <button
                key={st}
                type="button"
                onClick={() => setStatusFilter(st)}
                className={`rounded-full border px-2.5 py-0.5 text-xs font-semibold capitalize transition-colors ${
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

        <div className="flex items-center gap-2">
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
            className="rounded-xl border border-[#DDD6C8] bg-[#FAF8F4] px-2.5 py-1 text-xs text-[#171614]"
          >
            <option value="all">All</option>
            <option value="P1">P1 — Immediate</option>
            <option value="P2">P2 — This Sprint</option>
            <option value="P3">P3 — Planned</option>
            <option value="P4">P4 — Monitor</option>
          </select>
        </div>
      </div>

      {/* Compact Action Cards */}
      {filteredActions.length === 0 ? (
        <div className="rounded-[20px] border border-dashed border-[#DDD6C8] bg-white p-8 text-center text-sm text-[#6A645C]">
          No recommendations match the selected filters.
        </div>
      ) : (
        <div className="space-y-3">
          {filteredActions.map((action) => {
            const currentStatus = getStatus(action.id);
            const isExpanded = Boolean(expandedIds[action.id]);
            const isDismissed = currentStatus === "dismissed";

            return (
              <article
                key={action.id}
                className={`rounded-[20px] border border-[#E6E0D5] bg-white px-4 py-4 shadow-[0_1px_2px_rgba(23,22,20,0.03)] transition-opacity sm:px-5 ${
                  isDismissed ? "opacity-60" : ""
                }`}
              >
                <div className="flex flex-col gap-2 sm:flex-row sm:items-start sm:justify-between">
                  <div className="min-w-0 flex-1 space-y-1">
                    <div className="flex flex-wrap items-center gap-1.5">
                      <span className="rounded-full bg-[#171614] px-2 py-0.5 font-mono text-[10px] font-semibold text-[#FAF8F4]">
                        {action.priority}
                      </span>
                      <span
                        className={`rounded-full border px-2 py-0.5 text-[11px] font-semibold capitalize ${
                          SEVERITY_BADGE[action.severity]
                        }`}
                      >
                        {action.severity}
                      </span>
                      <span className="font-mono text-[10px] text-[#7A7368]">
                        {action.ruleId}
                      </span>
                      <span
                        className={`rounded-full border px-2 py-0.5 text-[11px] font-semibold capitalize ${
                          STATUS_BADGE[currentStatus]
                        }`}
                      >
                        {currentStatus}
                      </span>
                    </div>

                    <h2 className="font-editorial text-lg font-semibold leading-snug text-[#171614] sm:text-xl">
                      {action.title}
                    </h2>
                    <p className="text-xs text-[#6A645C]">
                      Linked: {action.relatedFindingTitle} ·{" "}
                      <span className="font-mono font-semibold text-[#171614]">
                        {action.blockedHoursImpact}h
                      </span>{" "}
                      · {action.blockedTasksImpact} tasks
                    </p>
                  </div>

                  <button
                    type="button"
                    onClick={() =>
                      setExpandedIds((prev) => ({
                        ...prev,
                        [action.id]: !prev[action.id],
                      }))
                    }
                    aria-expanded={isExpanded}
                    className="inline-flex shrink-0 items-center gap-1 self-start rounded-full border border-[#DDD6C8] bg-[#FAF8F4] px-3 py-1 text-xs font-semibold text-[#171614] hover:bg-[#EFEAE0]"
                  >
                    <span>{isExpanded ? "Hide details" : "Details"}</span>
                    <ChevronDownIcon
                      className={`h-3.5 w-3.5 text-[#6A645C] transition-transform ${
                        isExpanded ? "rotate-180" : ""
                      }`}
                    />
                  </button>
                </div>

                <p className="mt-2.5 text-xs leading-relaxed text-[#144B3F]">
                  <span className="font-semibold text-[#0E5E6F]">Action: </span>
                  {action.recommendedIntervention}
                </p>

                {/* Expanded Reasoning, Evidence & Assumptions */}
                {isExpanded ? (
                  <div className="mt-3.5 grid grid-cols-1 gap-3 border-t border-[#E6E0D5] pt-3.5 text-xs md:grid-cols-3">
                    <div className="space-y-1.5 rounded-xl border border-[#EAE4D8] bg-[#FAF8F4] p-3">
                      <p className="font-mono text-[10px] font-semibold uppercase tracking-wider text-[#7A7368]">
                        Why &amp; Expected Effect
                      </p>
                      <p className="text-[#4C463E]">{action.reason}</p>
                      <p className="pt-1 text-[#144B3F]">
                        <strong>Effect:</strong> {action.expectedEffect}
                      </p>
                    </div>

                    <div className="space-y-1.5 rounded-xl border border-[#EAE4D8] bg-[#FAF8F4] p-3">
                      <p className="font-mono text-[10px] font-semibold uppercase tracking-wider text-[#7A7368]">
                        Supporting Evidence
                      </p>
                      <ul className="list-disc space-y-0.5 pl-4 text-[#2E2B27]">
                        {action.supportingEvidence.map((item) => (
                          <li key={item}>{item}</li>
                        ))}
                      </ul>
                      <div className="flex flex-wrap gap-1 pt-1">
                        {action.affectedEmployees.map((emp) => (
                          <span
                            key={emp.id}
                            className="rounded-full border border-[#DFD8CA] bg-white px-2 py-0.5 text-[11px] font-medium text-[#171614]"
                          >
                            {emp.name}
                          </span>
                        ))}
                        {action.affectedProjects.map((proj) => (
                          <span
                            key={proj.id}
                            className="rounded-full border border-[#E6E0D5] bg-white px-2 py-0.5 text-[11px] text-[#5E584F]"
                          >
                            {proj.name}
                          </span>
                        ))}
                      </div>
                    </div>

                    <div className="space-y-1.5 rounded-xl border border-[#EAE4D8] bg-[#FAF8F4] p-3">
                      <p className="font-mono text-[10px] font-semibold uppercase tracking-wider text-[#7A7368]">
                        Assumptions
                      </p>
                      <ul className="list-disc space-y-0.5 pl-4 text-[#5E584F]">
                        {action.assumptions.map((item) => (
                          <li key={item}>{item}</li>
                        ))}
                      </ul>
                    </div>
                  </div>
                ) : null}

                {/* Status Controls & Deep Links */}
                <div className="mt-3 flex flex-wrap items-center justify-between gap-2.5 border-t border-[#F0EBE1] pt-3">
                  <div className="flex flex-wrap items-center gap-1.5">
                    <button
                      type="button"
                      onClick={() =>
                        updateActionStatus(
                          action.id,
                          currentStatus === "planned" ? "open" : "planned"
                        )
                      }
                      className={`rounded-full border px-2.5 py-1 text-[11px] font-semibold transition-colors ${
                        currentStatus === "planned"
                          ? "border-[#1B4FD8] bg-[#1B4FD8] text-white"
                          : "border-[#DDD6C8] bg-white text-[#171614] hover:bg-[#F4F0E8]"
                      }`}
                    >
                      {currentStatus === "planned" ? "Planned ✓" : "Plan"}
                    </button>

                    <button
                      type="button"
                      onClick={() =>
                        updateActionStatus(
                          action.id,
                          currentStatus === "completed" ? "open" : "completed"
                        )
                      }
                      className={`rounded-full border px-2.5 py-1 text-[11px] font-semibold transition-colors ${
                        currentStatus === "completed"
                          ? "border-[#115E4D] bg-[#115E4D] text-white"
                          : "border-[#DDD6C8] bg-white text-[#171614] hover:bg-[#F4F0E8]"
                      }`}
                    >
                      {currentStatus === "completed"
                        ? "Completed ✓"
                        : "Complete"}
                    </button>

                    {currentStatus === "dismissed" ? (
                      <button
                        type="button"
                        onClick={() => updateActionStatus(action.id, "open")}
                        className="rounded-full border border-[#DDD6C8] bg-[#FAF8F4] px-2.5 py-1 text-[11px] font-semibold text-[#171614]"
                      >
                        Restore
                      </button>
                    ) : confirmDismissId === action.id ? (
                      <div className="inline-flex items-center gap-1.5 rounded-full border border-[#F1C9C0] bg-[#FDF1EE] px-2.5 py-0.5 text-[11px]">
                        <span className="font-semibold text-[#A52E18]">
                          Dismiss?
                        </span>
                        <button
                          type="button"
                          onClick={() =>
                            updateActionStatus(action.id, "dismissed")
                          }
                          className="rounded-full bg-[#A52E18] px-2 py-0.5 text-[10px] font-semibold text-white"
                        >
                          Confirm
                        </button>
                        <button
                          type="button"
                          onClick={() => setConfirmDismissId(null)}
                          className="rounded-full bg-white px-2 py-0.5 text-[10px] font-semibold text-[#171614]"
                        >
                          Cancel
                        </button>
                      </div>
                    ) : (
                      <button
                        type="button"
                        onClick={() => setConfirmDismissId(action.id)}
                        className="rounded-full px-2.5 py-1 text-[11px] font-semibold text-[#7A7368] hover:bg-[#FDF1EE] hover:text-[#A52E18]"
                      >
                        Dismiss
                      </button>
                    )}
                  </div>

                  <div className="flex items-center gap-2 text-[11px]">
                    <Link
                      href={buildWorkspaceHref("/intelligence")}
                      className="font-semibold text-[#171614] underline underline-offset-2 hover:text-[#0E5E6F]"
                    >
                      Finding
                    </Link>
                    <span className="text-[#CFC7B9]">·</span>
                    <Link
                      href={buildWorkspaceHref("/dependency-map")}
                      className="font-semibold text-[#171614] underline underline-offset-2 hover:text-[#0E5E6F]"
                    >
                      Map
                    </Link>
                    <span className="text-[#CFC7B9]">·</span>
                    <Link
                      href={buildWorkspaceHref("/simulator")}
                      className="font-semibold text-[#0E5E6F] underline underline-offset-2 hover:text-[#171614]"
                    >
                      Simulate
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
