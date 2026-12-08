"use client";

import { Handle, Position, type Node, type NodeProps } from "@xyflow/react";
import type {
  DependencyGraphNode,
  NodeSeverityState,
} from "@/lib/graph/types";

export interface CustomFlowNodeData extends Record<string, unknown> {
  readonly graphNode: DependencyGraphNode;
  readonly highlightRole:
    | "selected"
    | "finding"
    | "upstream"
    | "downstream"
    | "dimmed"
    | "default";
}

export type CustomFlowNode = Node<CustomFlowNodeData>;

const SEVERITY_BORDER: Record<NodeSeverityState, string> = {
  critical: "border-[#DF4B26] bg-[#FFF8F6]",
  high: "border-[#DF8B17] bg-[#FFFDF7]",
  medium: "border-[#3D6CE0] bg-white",
  low: "border-[#1B8A72] bg-white",
  none: "border-[#DDD6C8] bg-white",
};

const SEVERITY_PILL: Record<NodeSeverityState, string> = {
  critical: "bg-[#FDF1EE] text-[#A52E18] border-[#F1C9C0]",
  high: "bg-[#FDF6E7] text-[#855A10] border-[#E9D7B0]",
  medium: "bg-[#EFF4FD] text-[#1B4FD8] border-[#C7D7F5]",
  low: "bg-[#EDF7F3] text-[#115E4D] border-[#C2DFD5]",
  none: "bg-[#F4F0E8] text-[#5E584F] border-[#DFD8CA]",
};

function getHighlightRing(role: CustomFlowNodeData["highlightRole"]): string {
  switch (role) {
    case "selected":
      return "ring-2 ring-[#171614] ring-offset-2 ring-offset-[#FAF8F4] shadow-md";
    case "finding":
      return "ring-2 ring-[#DF4B26] ring-offset-2 ring-offset-[#FAF8F4] shadow-md";
    case "upstream":
      return "ring-2 ring-[#1B4FD8] ring-offset-1 shadow-sm";
    case "downstream":
      return "ring-2 ring-[#DF8B17] ring-offset-1 shadow-sm";
    case "dimmed":
      return "opacity-35";
    default:
      return "shadow-[0_1px_3px_rgba(23,22,20,0.06)]";
  }
}

export function EmployeeFlowNode({ data }: NodeProps<CustomFlowNode>) {
  const { graphNode, highlightRole } = data;
  const details = graphNode.details;
  if (details.kind !== "employee") return null;

  return (
    <div
      className={`w-[250px] rounded-2xl border-2 px-3.5 py-2.5 transition-all ${
        SEVERITY_BORDER[graphNode.severity]
      } ${getHighlightRing(highlightRole)}`}
    >
      <Handle
        type="target"
        position={Position.Left}
        className="!h-2 !w-2 !border-[#FAF8F4] !bg-[#7A7368]"
      />
      <div className="flex items-center justify-between gap-2">
        <span className="font-mono text-[9px] font-bold uppercase tracking-[0.14em] text-[#7A7368]">
          Employee
        </span>
        <div className="flex items-center gap-1">
          {!details.hasBackup ? (
            <span className="rounded-full bg-[#FDF1EE] px-1.5 py-0.5 text-[9px] font-semibold text-[#A52E18]">
              No backup
            </span>
          ) : null}
          {graphNode.severity !== "none" ? (
            <span
              className={`rounded-full border px-1.5 py-0.5 text-[9px] font-semibold capitalize ${
                SEVERITY_PILL[graphNode.severity]
              }`}
            >
              {graphNode.severity}
            </span>
          ) : null}
        </div>
      </div>

      <p className="mt-1 truncate text-sm font-bold text-[#171614]">
        {details.name}
      </p>
      <p className="truncate text-[11px] text-[#5E584F]">{details.role}</p>

      <div className="mt-2 flex items-center gap-2 border-t border-[#EFEAE0] pt-1.5 font-mono text-[10px] text-[#5E584F]">
        <span>{details.assignedTaskCount} tasks</span>
        <span>·</span>
        <span>{details.pendingApprovalCount} apr</span>
        <span>·</span>
        <span>{details.downstreamDependentCount} deps</span>
      </div>

      <Handle
        type="source"
        position={Position.Right}
        className="!h-2.5 !w-2.5 !border-[#FAF8F4] !bg-[#171614]"
      />
    </div>
  );
}

export function ApprovalFlowNode({ data }: NodeProps<CustomFlowNode>) {
  const { graphNode, highlightRole } = data;
  const details = graphNode.details;
  if (details.kind !== "approval") return null;

  return (
    <div
      className={`w-[255px] rounded-2xl border-2 px-3.5 py-2.5 transition-all ${
        SEVERITY_BORDER[graphNode.severity]
      } ${getHighlightRing(highlightRole)}`}
    >
      <Handle
        type="target"
        position={Position.Left}
        className="!h-2.5 !w-2.5 !border-[#FAF8F4] !bg-[#DF8B17]"
      />
      <div className="flex items-center justify-between gap-2">
        <span className="font-mono text-[9px] font-bold uppercase tracking-[0.14em] text-[#855A10]">
          Approval Gate
        </span>
        <span
          className={`rounded-full border px-1.5 py-0.5 font-mono text-[9px] font-semibold ${
            SEVERITY_PILL[graphNode.severity]
          }`}
        >
          {details.waitingTaskIds.length} waiting
        </span>
      </div>

      <p className="mt-1 truncate text-xs font-bold text-[#171614]">
        {details.stageName}
      </p>
      <p className="truncate text-[11px] text-[#5E584F]">
        Owner: {details.approverName}
      </p>

      <div className="mt-2 flex items-center justify-between border-t border-[#EFEAE0] pt-1.5 font-mono text-[10px] text-[#5E584F]">
        <span>Avg wait: {details.avgWaitHours}h</span>
        <span>{details.routineCount} routine</span>
      </div>

      <Handle
        type="source"
        position={Position.Right}
        className="!h-2.5 !w-2.5 !border-[#FAF8F4] !bg-[#DF8B17]"
      />
    </div>
  );
}

export function TaskFlowNode({ data }: NodeProps<CustomFlowNode>) {
  const { graphNode, highlightRole } = data;
  const details = graphNode.details;
  if (details.kind !== "task") return null;

  const statusLabel = details.status.replace("_", " ");

  return (
    <div
      className={`w-[275px] rounded-2xl border-2 px-3.5 py-2.5 transition-all ${
        SEVERITY_BORDER[graphNode.severity]
      } ${getHighlightRing(highlightRole)}`}
    >
      <Handle
        type="target"
        position={Position.Left}
        className="!h-2.5 !w-2.5 !border-[#FAF8F4] !bg-[#1B4FD8]"
      />
      <div className="flex items-center justify-between gap-2">
        <span className="font-mono text-[9px] font-bold uppercase tracking-[0.14em] text-[#1B4FD8]">
          Task · {details.priority}
        </span>
        <span
          className={`rounded-full border px-1.5 py-0.5 text-[9px] font-semibold capitalize ${
            details.status === "blocked"
              ? "border-[#F1C9C0] bg-[#FDF1EE] text-[#A52E18]"
              : details.status === "waiting_approval"
                ? "border-[#E9D7B0] bg-[#FDF6E7] text-[#855A10]"
                : details.status === "completed"
                  ? "border-[#C2DFD5] bg-[#EDF7F3] text-[#115E4D]"
                  : "border-[#DFD8CA] bg-[#F4F0E8] text-[#5E584F]"
          }`}
        >
          {statusLabel}
        </span>
      </div>

      <p className="mt-1 line-clamp-1 text-xs font-bold text-[#171614]">
        {details.title}
      </p>
      <div className="mt-1.5 flex items-center justify-between font-mono text-[10px] text-[#6A645C]">
        <span className="truncate">{details.assigneeName}</span>
        {details.blockedHours > 0 ? (
          <span className="shrink-0 font-semibold text-[#A52E18]">
            {details.blockedHours}h blocked
          </span>
        ) : (
          <span className="shrink-0 text-[#115E4D]">0h blocked</span>
        )}
      </div>

      <Handle
        type="source"
        position={Position.Right}
        className="!h-2.5 !w-2.5 !border-[#FAF8F4] !bg-[#1B4FD8]"
      />
    </div>
  );
}

export function ProjectFlowNode({ data }: NodeProps<CustomFlowNode>) {
  const { graphNode, highlightRole } = data;
  const details = graphNode.details;
  if (details.kind !== "project") return null;

  return (
    <div
      className={`w-[260px] rounded-2xl border-2 px-3.5 py-3 transition-all ${
        SEVERITY_BORDER[graphNode.severity]
      } ${getHighlightRing(highlightRole)}`}
    >
      <Handle
        type="target"
        position={Position.Left}
        className="!h-2.5 !w-2.5 !border-[#FAF8F4] !bg-[#0E5E6F]"
      />
      <div className="flex items-center justify-between gap-2">
        <span className="font-mono text-[9px] font-bold uppercase tracking-[0.14em] text-[#0E5E6F]">
          Project
        </span>
        <span
          className={`rounded-full border px-1.5 py-0.5 text-[9px] font-semibold capitalize ${
            details.status === "delayed"
              ? "border-[#F1C9C0] bg-[#FDF1EE] text-[#A52E18]"
              : details.status === "at_risk"
                ? "border-[#E9D7B0] bg-[#FDF6E7] text-[#855A10]"
                : "border-[#C2DFD5] bg-[#EDF7F3] text-[#115E4D]"
          }`}
        >
          {details.status.replace("_", " ")}
        </span>
      </div>

      <p className="mt-1 truncate text-xs font-bold text-[#171614]">
        {details.name}
      </p>
      <p className="truncate text-[11px] text-[#5E584F]">
        {details.client} · Due {details.dueDate}
      </p>

      <div className="mt-2 flex items-center justify-between border-t border-[#EFEAE0] pt-1.5 font-mono text-[10px] text-[#5E584F]">
        <span>
          {details.stalledTaskCount}/{details.totalTaskCount} stalled
        </span>
        <span className="font-semibold text-[#171614]">
          {details.blockedHours}h
        </span>
      </div>
    </div>
  );
}

export const DEPENDENCY_NODE_TYPES = {
  employee: EmployeeFlowNode,
  approval: ApprovalFlowNode,
  task: TaskFlowNode,
  project: ProjectFlowNode,
};
