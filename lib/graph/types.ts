import type { ProjectStatus, TaskPriority, TaskStatus } from "../domain/types.ts";
import type { FindingSeverity } from "../intelligence/types.ts";

export type GraphNodeKind = "employee" | "approval" | "task" | "project";

export type GraphEdgeKind =
  | "assigned_to"
  | "depends_on"
  | "requires_approval_from"
  | "blocks";

export type NodeSeverityState = FindingSeverity | "none";

export interface GraphFilterState {
  readonly projectId: string;
  readonly employeeId: string;
  readonly severity: "all" | FindingSeverity;
  readonly blockedOnly: boolean;
  readonly edgeTypes: readonly GraphEdgeKind[];
  readonly focusedMode: boolean;
  readonly selectedFindingId: string | null;
}

export interface EmployeeNodeDetails {
  readonly kind: "employee";
  readonly memberId: string;
  readonly name: string;
  readonly role: string;
  readonly department: string;
  readonly weeklyCapacityHours: number;
  readonly assignedTaskCount: number;
  readonly stalledAssignedTaskCount: number;
  readonly pendingApprovalCount: number;
  readonly downstreamDependentCount: number;
  readonly hasBackup: boolean;
  readonly relatedFindingIds: readonly string[];
}

export interface ApprovalNodeDetails {
  readonly kind: "approval";
  readonly approverId: string;
  readonly approverName: string;
  readonly approverRole: string;
  readonly stageName: string;
  readonly totalApprovalTasks: number;
  readonly waitingTaskIds: readonly string[];
  readonly waitingTaskTitles: readonly string[];
  readonly routineCount: number;
  readonly strategicCount: number;
  readonly avgWaitHours: number;
  readonly relatedFindingIds: readonly string[];
}

export interface TaskNodeDetails {
  readonly kind: "task";
  readonly taskId: string;
  readonly projectId: string;
  readonly projectName: string;
  readonly title: string;
  readonly status: TaskStatus;
  readonly priority: TaskPriority;
  readonly assigneeId: string;
  readonly assigneeName: string;
  readonly assigneeRole: string;
  readonly approverName: string | null;
  readonly dueDate: string | null;
  readonly blockedHours: number;
  readonly approvalWaitHours: number;
  readonly blockedReason: string | null;
  readonly upstreamTaskIds: readonly string[];
  readonly downstreamTaskIds: readonly string[];
  readonly relatedFindingIds: readonly string[];
}

export interface ProjectNodeDetails {
  readonly kind: "project";
  readonly projectId: string;
  readonly name: string;
  readonly client: string;
  readonly status: ProjectStatus;
  readonly dueDate: string;
  readonly category: string;
  readonly totalTaskCount: number;
  readonly stalledTaskCount: number;
  readonly blockedHours: number;
  readonly dependencyCount: number;
  readonly relatedFindingIds: readonly string[];
}

export type GraphNodeDetails =
  | EmployeeNodeDetails
  | ApprovalNodeDetails
  | TaskNodeDetails
  | ProjectNodeDetails;

export interface DependencyGraphNode {
  readonly id: string;
  readonly kind: GraphNodeKind;
  readonly label: string;
  readonly subtitle: string;
  readonly position: { readonly x: number; readonly y: number };
  readonly severity: NodeSeverityState;
  readonly isBlocked: boolean;
  readonly isBottleneck: boolean;
  readonly details: GraphNodeDetails;
}

export interface DependencyGraphEdge {
  readonly id: string;
  readonly source: string;
  readonly target: string;
  readonly kind: GraphEdgeKind;
  readonly label: string;
  readonly isBottleneckPath: boolean;
}

export interface DependencyGraphData {
  readonly nodes: readonly DependencyGraphNode[];
  readonly edges: readonly DependencyGraphEdge[];
  readonly nodeById: ReadonlyMap<string, DependencyGraphNode>;
  readonly stats: {
    readonly totalNodes: number;
    readonly totalEdges: number;
    readonly employeeNodes: number;
    readonly approvalNodes: number;
    readonly taskNodes: number;
    readonly projectNodes: number;
    readonly bottleneckNodes: number;
  };
  readonly isFocusedViewActive: boolean;
}

export interface GraphHighlightState {
  readonly selectedNodeId: string | null;
  readonly upstreamNodeIds: ReadonlySet<string>;
  readonly downstreamNodeIds: ReadonlySet<string>;
  readonly findingNodeIds: ReadonlySet<string>;
  readonly highlightedEdgeIds: ReadonlySet<string>;
}

export const ALL_GRAPH_EDGE_KINDS: readonly GraphEdgeKind[] = [
  "assigned_to",
  "depends_on",
  "requires_approval_from",
  "blocks",
];

export const DEFAULT_GRAPH_FILTERS: GraphFilterState = {
  projectId: "all",
  employeeId: "all",
  severity: "all",
  blockedOnly: false,
  edgeTypes: ALL_GRAPH_EDGE_KINDS,
  focusedMode: false,
  selectedFindingId: null,
};
