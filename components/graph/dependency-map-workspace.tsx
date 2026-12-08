"use client";

import {
  Background,
  Controls,
  MarkerType,
  MiniMap,
  ReactFlow,
  ReactFlowProvider,
  useReactFlow,
  type Edge,
} from "@xyflow/react";
import "@xyflow/react/dist/style.css";
import { useCallback, useEffect, useMemo, useState } from "react";
import {
  DEPENDENCY_NODE_TYPES,
  type CustomFlowNode,
} from "@/components/graph/custom-nodes";
import { BrandPaletteDots } from "@/components/ui/brand-aura";
import type { AgencyDataset } from "@/lib/domain/types";
import {
  buildDependencyGraph,
  computeGraphHighlights,
} from "@/lib/graph/builder";
import {
  ALL_GRAPH_EDGE_KINDS,
  DEFAULT_GRAPH_FILTERS,
  type DependencyGraphNode,
  type GraphEdgeKind,
  type GraphFilterState,
} from "@/lib/graph/types";
import type {
  FindingSeverity,
  IntelligenceFinding,
  IntelligenceReport,
} from "@/lib/intelligence/types";

const EDGE_LABELS: Record<GraphEdgeKind, string> = {
  assigned_to: "Assigned To",
  depends_on: "Depends On",
  requires_approval_from: "Requires Approval",
  blocks: "Blocks",
};

const EDGE_COLORS: Record<GraphEdgeKind, string> = {
  assigned_to: "#9A9286",
  depends_on: "#3D6CE0",
  requires_approval_from: "#DF8B17",
  blocks: "#DF4B26",
};

interface DependencyMapWorkspaceProps {
  dataset: AgencyDataset;
  report: IntelligenceReport;
}

function DependencyMapInner({ dataset, report }: DependencyMapWorkspaceProps) {
  const { fitView } = useReactFlow();

  const [filters, setFilters] = useState<GraphFilterState>({
    ...DEFAULT_GRAPH_FILTERS,
    focusedMode: true,
  });
  const [selectedNodeId, setSelectedNodeId] = useState<string | null>(null);

  const selectedFinding = useMemo<IntelligenceFinding | null>(() => {
    if (!filters.selectedFindingId) return null;
    return (
      report.findings.find((f) => f.id === filters.selectedFindingId) ?? null
    );
  }, [filters.selectedFindingId, report.findings]);

  const graph = useMemo(
    () => buildDependencyGraph(dataset, report, filters),
    [dataset, report, filters]
  );

  const activeSelectedNodeId =
    selectedNodeId && graph.nodeById.has(selectedNodeId)
      ? selectedNodeId
      : null;

  const highlights = useMemo(
    () =>
      computeGraphHighlights(graph, activeSelectedNodeId, selectedFinding),
    [graph, activeSelectedNodeId, selectedFinding]
  );

  const hasActiveHighlight =
    activeSelectedNodeId !== null || selectedFinding !== null;

  const flowNodes = useMemo<CustomFlowNode[]>(() => {
    return graph.nodes.map((node) => {
      let highlightRole: CustomFlowNode["data"]["highlightRole"] = "default";

      if (activeSelectedNodeId === node.id) {
        highlightRole = "selected";
      } else if (highlights.upstreamNodeIds.has(node.id)) {
        highlightRole = "upstream";
      } else if (highlights.downstreamNodeIds.has(node.id)) {
        highlightRole = "downstream";
      } else if (highlights.findingNodeIds.has(node.id)) {
        highlightRole = "finding";
      } else if (hasActiveHighlight) {
        highlightRole = "dimmed";
      }

      return {
        id: node.id,
        type: node.kind,
        position: node.position,
        data: {
          graphNode: node,
          highlightRole,
        },
      };
    });
  }, [graph.nodes, activeSelectedNodeId, highlights, hasActiveHighlight]);

  const flowEdges = useMemo<Edge[]>(() => {
    return graph.edges.map((edge) => {
      const isHighlighted = highlights.highlightedEdgeIds.has(edge.id);
      const dimmed = hasActiveHighlight && !isHighlighted;
      const strokeColor = EDGE_COLORS[edge.kind];

      return {
        id: edge.id,
        source: edge.source,
        target: edge.target,
        type: "smoothstep",
        animated: edge.kind === "blocks" && !dimmed,
        label: isHighlighted ? edge.label : undefined,
        labelStyle: {
          fontSize: 10,
          fontWeight: 600,
          fill: "#171614",
        },
        labelBgStyle: {
          fill: "#FAF8F4",
          fillOpacity: 0.92,
        },
        style: {
          stroke: strokeColor,
          strokeWidth: isHighlighted ? 2.6 : edge.isBottleneckPath ? 2 : 1.3,
          opacity: dimmed ? 0.14 : isHighlighted ? 1 : 0.72,
          strokeDasharray:
            edge.kind === "assigned_to" ? "5 4" : undefined,
        },
        markerEnd: {
          type: MarkerType.ArrowClosed,
          color: strokeColor,
          width: 16,
          height: 16,
        },
      };
    });
  }, [graph.edges, highlights.highlightedEdgeIds, hasActiveHighlight]);

  // Fit graph cleanly whenever filtered nodes change
  useEffect(() => {
    if (flowNodes.length === 0) return;
    const timer = window.setTimeout(() => {
      fitView({ padding: 0.16, duration: 280 });
    }, 40);
    return () => window.clearTimeout(timer);
  }, [flowNodes.length, filters.projectId, filters.employeeId, filters.selectedFindingId, filters.focusedMode, fitView]);

  const handleToggleEdgeType = useCallback((kind: GraphEdgeKind) => {
    setFilters((prev) => {
      const exists = prev.edgeTypes.includes(kind);
      const next = exists
        ? prev.edgeTypes.filter((k) => k !== kind)
        : [...prev.edgeTypes, kind];
      return { ...prev, edgeTypes: next };
    });
  }, []);

  const handleResetFilters = useCallback(() => {
    setFilters({ ...DEFAULT_GRAPH_FILTERS, focusedMode: true });
    setSelectedNodeId(null);
  }, []);

  const selectedNode: DependencyGraphNode | null = activeSelectedNodeId
    ? graph.nodeById.get(activeSelectedNodeId) ?? null
    : null;

  return (
    <div className="space-y-5">
      {/* Filter & Phase 2 Finding Controls */}
      {/* Plain-English Quick Tip Bar */}
      <div className="flex flex-wrap items-center justify-between gap-2 rounded-2xl border border-[#DFD8CA] bg-[#F7F3EB] px-4 py-2.5 text-xs text-[#4C463E]">
        <p>
          <strong className="font-semibold text-[#171614]">
            How to read this map:{" "}
          </strong>
          Click any person, approval, task, or project card to trace what is
          blocking it and what is waiting on it.{" "}
          <span className="font-semibold text-[#A52E18]">
            Red animated arrows
          </span>{" "}
          mark active blocks.
        </p>
        <span className="font-mono text-[10px] text-[#7A7368]">
          Scroll to zoom · Drag to pan
        </span>
      </div>

      <section className="space-y-3 rounded-[22px] border border-[#E6E0D5] bg-white p-4 shadow-[0_1px_3px_rgba(23,22,20,0.03)]">
        <div className="grid grid-cols-1 gap-3 sm:grid-cols-2 lg:grid-cols-5">
          {/* Project Filter */}
          <div>
            <label
              htmlFor="graph-filter-project"
              className="mb-1 block font-mono text-[10px] font-semibold uppercase tracking-[0.12em] text-[#7A7368]"
            >
              Project
            </label>
            <select
              id="graph-filter-project"
              value={filters.projectId}
              onChange={(e) =>
                setFilters((prev) => ({ ...prev, projectId: e.target.value }))
              }
              className="w-full rounded-xl border border-[#DDD6C8] bg-[#FAF8F4] px-2.5 py-1.5 text-xs text-[#171614]"
            >
              <option value="all">
                All projects ({dataset.projects.length})
              </option>
              {dataset.projects.map((project) => (
                <option key={project.id} value={project.id}>
                  {project.name}
                </option>
              ))}
            </select>
          </div>

          {/* Employee Filter */}
          <div>
            <label
              htmlFor="graph-filter-employee"
              className="mb-1 block font-mono text-[10px] font-semibold uppercase tracking-[0.12em] text-[#7A7368]"
            >
              Employee / Role
            </label>
            <select
              id="graph-filter-employee"
              value={filters.employeeId}
              onChange={(e) =>
                setFilters((prev) => ({ ...prev, employeeId: e.target.value }))
              }
              className="w-full rounded-xl border border-[#DDD6C8] bg-[#FAF8F4] px-2.5 py-1.5 text-xs text-[#171614]"
            >
              <option value="all">All roles ({dataset.members.length})</option>
              {dataset.members.map((member) => (
                <option key={member.id} value={member.id}>
                  {member.name} ({member.role})
                </option>
              ))}
            </select>
          </div>

          {/* Severity Filter */}
          <div>
            <label
              htmlFor="graph-filter-severity"
              className="mb-1 block font-mono text-[10px] font-semibold uppercase tracking-[0.12em] text-[#7A7368]"
            >
              Bottleneck Severity
            </label>
            <select
              id="graph-filter-severity"
              value={filters.severity}
              onChange={(e) =>
                setFilters((prev) => ({
                  ...prev,
                  severity: e.target.value as "all" | FindingSeverity,
                }))
              }
              className="w-full rounded-xl border border-[#DDD6C8] bg-[#FAF8F4] px-2.5 py-1.5 text-xs text-[#171614]"
            >
              <option value="all">All severities</option>
              <option value="critical">Critical</option>
              <option value="high">High</option>
              <option value="medium">Medium</option>
              <option value="low">Low</option>
            </select>
          </div>

          {/* Phase 2 Finding Highlight Selector */}
          <div className="sm:col-span-2">
            <label
              htmlFor="graph-filter-finding"
              className="mb-1 block font-mono text-[10px] font-semibold uppercase tracking-[0.12em] text-[#7A7368]"
            >
              Highlight Bottleneck Finding
            </label>
            <select
              id="graph-filter-finding"
              value={filters.selectedFindingId ?? ""}
              onChange={(e) => {
                const value = e.target.value || null;
                setFilters((prev) => ({ ...prev, selectedFindingId: value }));
                if (value) setSelectedNodeId(null);
              }}
              className="w-full rounded-xl border border-[#DDD6C8] bg-[#FAF8F4] px-2.5 py-1.5 text-xs text-[#171614]"
            >
              <option value="">None (click any node to inspect)</option>
              {report.findings.map((finding) => (
                <option key={finding.id} value={finding.id}>
                  [{finding.severity.toUpperCase()}] {finding.detectionRule.ruleId}:{" "}
                  {finding.title}
                </option>
              ))}
            </select>
          </div>
        </div>

        {/* Edge Type Pills, Toggles & Fit Button */}
        <div className="flex flex-wrap items-center justify-between gap-3 border-t border-[#F0EBE1] pt-3">
          <div className="flex flex-wrap items-center gap-1.5">
            <span className="mr-1 font-mono text-[10px] font-semibold uppercase tracking-[0.12em] text-[#7A7368]">
              Edges
            </span>
            {ALL_GRAPH_EDGE_KINDS.map((kind) => {
              const active = filters.edgeTypes.includes(kind);
              return (
                <button
                  key={kind}
                  type="button"
                  onClick={() => handleToggleEdgeType(kind)}
                  className={`inline-flex items-center gap-1.5 rounded-full border px-2.5 py-1 text-[11px] font-semibold transition-colors ${
                    active
                      ? "border-[#171614] bg-[#171614] text-[#FAF8F4]"
                      : "border-[#E6E0D5] bg-[#FAF8F4] text-[#6A645C] hover:bg-[#F0EBE1]"
                  }`}
                >
                  <span
                    className="h-2 w-2 rounded-full"
                    style={{ backgroundColor: EDGE_COLORS[kind] }}
                    aria-hidden="true"
                  />
                  {EDGE_LABELS[kind]}
                </button>
              );
            })}
          </div>

          <div className="flex flex-wrap items-center gap-2 text-xs">
            <label className="inline-flex cursor-pointer items-center gap-1.5 rounded-full border border-[#E6E0D5] bg-[#FAF8F4] px-3 py-1 font-medium text-[#171614]">
              <input
                type="checkbox"
                checked={filters.blockedOnly}
                onChange={(e) =>
                  setFilters((prev) => ({
                    ...prev,
                    blockedOnly: e.target.checked,
                  }))
                }
                className="accent-[#171614]"
              />
              Blocked only
            </label>

            <label className="inline-flex cursor-pointer items-center gap-1.5 rounded-full border border-[#E6E0D5] bg-[#FAF8F4] px-3 py-1 font-medium text-[#171614]">
              <input
                type="checkbox"
                checked={filters.focusedMode}
                onChange={(e) =>
                  setFilters((prev) => ({
                    ...prev,
                    focusedMode: e.target.checked,
                  }))
                }
                className="accent-[#171614]"
              />
              Focused view
            </label>

            <button
              type="button"
              onClick={() => fitView({ padding: 0.16, duration: 280 })}
              className="rounded-full border border-[#DDD6C8] bg-white px-3 py-1 font-semibold text-[#171614] hover:bg-[#F4F0E8]"
            >
              Fit to screen
            </button>

            <button
              type="button"
              onClick={handleResetFilters}
              className="rounded-full border border-[#DDD6C8] bg-[#FAF8F4] px-3 py-1 font-semibold text-[#5E584F] hover:bg-[#EFEAE0]"
            >
              Reset
            </button>
          </div>
        </div>
      </section>

      {/* Main Graph + Side Inspector Grid */}
      <div className="grid grid-cols-1 gap-5 xl:grid-cols-12">
        {/* Interactive React Flow Canvas */}
        <section className="overflow-hidden rounded-[24px] border border-[#E6E0D5] bg-[#FAF8F4] shadow-[0_1px_3px_rgba(23,22,20,0.03)] xl:col-span-8">
          <div className="flex flex-wrap items-center justify-between gap-2 border-b border-[#EAE4D8] bg-white px-4 py-2.5 text-xs">
            <div className="flex flex-wrap items-center gap-2 text-[#5E584F]">
              <span className="font-mono font-semibold text-[#171614]">
                {graph.stats.totalNodes} nodes
              </span>
              <span>·</span>
              <span className="font-mono font-semibold text-[#171614]">
                {graph.stats.totalEdges} edges
              </span>
              <span>·</span>
              <span>
                {graph.stats.employeeNodes} roles · {graph.stats.approvalNodes}{" "}
                approvals · {graph.stats.taskNodes} tasks ·{" "}
                {graph.stats.projectNodes} projects
              </span>
            </div>
            {graph.isFocusedViewActive ? (
              <span className="rounded-full border border-[#E9D7B0] bg-[#FDF6E7] px-2.5 py-0.5 text-[11px] font-semibold text-[#855A10]">
                Focused on stalled &amp; bottleneck chains
              </span>
            ) : null}
          </div>

          {flowNodes.length === 0 ? (
            <div className="flex h-[520px] flex-col items-center justify-center gap-3 p-8 text-center">
              <p className="font-editorial text-xl font-semibold text-[#171614]">
                No matching dependencies in this view
              </p>
              <p className="max-w-md text-xs text-[#6A645C]">
                Your current filters excluded all tasks and relationships. Reset
                filters to restore the agency dependency graph.
              </p>
              <button
                type="button"
                onClick={handleResetFilters}
                className="rounded-full bg-[#171614] px-4 py-2 text-xs font-semibold text-[#FAF8F4] hover:bg-[#2F2D29]"
              >
                Reset filters
              </button>
            </div>
          ) : (
            <div className="h-[520px] w-full sm:h-[600px]">
              <ReactFlow
                nodes={flowNodes}
                edges={flowEdges}
                nodeTypes={DEPENDENCY_NODE_TYPES}
                onNodeClick={(_event, node) => {
                  setSelectedNodeId((prev) =>
                    prev === node.id ? null : node.id
                  );
                }}
                onPaneClick={() => setSelectedNodeId(null)}
                fitView
                minZoom={0.25}
                maxZoom={1.75}
                proOptions={{ hideAttribution: true }}
              >
                <Background color="#DCD4C6" gap={20} size={1} />
                <Controls showInteractive={false} />
                <MiniMap
                  pannable
                  zoomable
                  nodeColor={(node) => {
                    const data = node.data as CustomFlowNode["data"] | undefined;
                    const sev = data?.graphNode.severity;
                    if (sev === "critical") return "#DF4B26";
                    if (sev === "high") return "#DF8B17";
                    if (sev === "medium") return "#3D6CE0";
                    return "#9A9286";
                  }}
                />
              </ReactFlow>
            </div>
          )}

          {/* Visual Legend */}
          <div className="flex flex-wrap items-center gap-x-4 gap-y-2 border-t border-[#EAE4D8] bg-white px-4 py-3 text-[11px] text-[#5E584F]">
            <span className="font-mono text-[10px] font-semibold uppercase tracking-[0.12em] text-[#7A7368]">
              Legend
            </span>
            <span className="inline-flex items-center gap-1.5">
              <span className="h-2.5 w-2.5 rounded-full bg-[#DF4B26]" />
              Critical / Blocks
            </span>
            <span className="inline-flex items-center gap-1.5">
              <span className="h-2.5 w-2.5 rounded-full bg-[#DF8B17]" />
              High / Approval / Downstream
            </span>
            <span className="inline-flex items-center gap-1.5">
              <span className="h-2.5 w-2.5 rounded-full bg-[#3D6CE0]" />
              Medium / Upstream / Depends On
            </span>
            <span className="inline-flex items-center gap-1.5">
              <span className="h-2.5 w-2.5 rounded-full bg-[#1B8A72]" />
              Low / Healthy
            </span>
            <span className="inline-flex items-center gap-1.5">
              <span className="inline-block h-0.5 w-4 border-t-2 border-dashed border-[#9A9286]" />
              Assigned To
            </span>
          </div>
        </section>

        {/* Side Details Inspector */}
        <aside className="flex flex-col gap-4 rounded-[24px] border border-[#E6E0D5] bg-white p-5 shadow-[0_1px_3px_rgba(23,22,20,0.03)] xl:col-span-4">
          <div className="flex items-center justify-between border-b border-[#EFEAE0] pb-3">
            <h2 className="font-editorial text-xl font-semibold text-[#171614]">
              Inspector
            </h2>
            <BrandPaletteDots variant="flow" />
          </div>

          {selectedNode ? (
            <NodeDetailsPanel
              node={selectedNode}
              upstreamCount={highlights.upstreamNodeIds.size}
              downstreamCount={highlights.downstreamNodeIds.size}
              report={report}
              onSelectFinding={(findingId) => {
                setFilters((prev) => ({
                  ...prev,
                  selectedFindingId: findingId,
                }));
              }}
            />
          ) : selectedFinding ? (
            <FindingDetailsPanel
              finding={selectedFinding}
              onFocusTask={(taskId) => setSelectedNodeId(`tsk:${taskId}`)}
              onClearFinding={() =>
                setFilters((prev) => ({ ...prev, selectedFindingId: null }))
              }
            />
          ) : (
            <div className="space-y-4 text-xs leading-relaxed text-[#5E584F]">
              <p>
                Click any <strong className="text-[#171614]">Employee</strong>,{" "}
                <strong className="text-[#171614]">Approval Gate</strong>,{" "}
                <strong className="text-[#171614]">Task</strong>, or{" "}
                <strong className="text-[#171614]">Project</strong> node to
                highlight its upstream dependencies and downstream impact.
              </p>

              <div className="space-y-2 border-t border-[#EFEAE0] pt-4">
                <p className="font-mono text-[10px] font-semibold uppercase tracking-[0.12em] text-[#7A7368]">
                  Jump to Top Critical Bottlenecks
                </p>
                <div className="space-y-2">
                  {report.findings.slice(0, 5).map((finding) => (
                    <button
                      key={finding.id}
                      type="button"
                      onClick={() =>
                        setFilters((prev) => ({
                          ...prev,
                          selectedFindingId: finding.id,
                        }))
                      }
                      className="w-full rounded-xl border border-[#EAE4D8] bg-[#FAF8F4] px-3 py-2.5 text-left transition-colors hover:border-[#171614]"
                    >
                      <div className="flex items-center justify-between gap-2">
                        <span className="font-mono text-[10px] font-semibold uppercase text-[#A52E18]">
                          {finding.detectionRule.ruleId} · {finding.severity}
                        </span>
                        <span className="font-mono text-[10px] font-semibold text-[#171614]">
                          {finding.impact.blockedHours}h
                        </span>
                      </div>
                      <p className="mt-1 text-xs font-semibold text-[#171614]">
                        {finding.title}
                      </p>
                    </button>
                  ))}
                </div>
              </div>
            </div>
          )}
        </aside>
      </div>
    </div>
  );
}

function NodeDetailsPanel({
  node,
  upstreamCount,
  downstreamCount,
  report,
  onSelectFinding,
}: {
  node: DependencyGraphNode;
  upstreamCount: number;
  downstreamCount: number;
  report: IntelligenceReport;
  onSelectFinding: (findingId: string) => void;
}) {
  const details = node.details;
  const relatedFindings = report.findings.filter((f) =>
    details.relatedFindingIds.includes(f.id)
  );

  return (
    <div className="space-y-4 text-xs">
      <div>
        <span className="font-mono text-[10px] font-semibold uppercase tracking-[0.14em] text-[#7A7368]">
          {details.kind} node · severity: {node.severity}
        </span>
        <h3 className="font-editorial mt-1 text-xl font-semibold text-[#171614]">
          {node.label}
        </h3>
        <p className="mt-0.5 text-[#6A645C]">{node.subtitle}</p>
      </div>

      <div className="grid grid-cols-2 gap-2.5">
        <div className="rounded-xl border border-[#EAE4D8] bg-[#FAF8F4] p-3">
          <p className="text-[10px] font-medium text-[#7A7368]">
            Upstream nodes
          </p>
          <p className="mt-0.5 font-mono text-base font-bold text-[#1B4FD8]">
            {upstreamCount}
          </p>
        </div>
        <div className="rounded-xl border border-[#EAE4D8] bg-[#FAF8F4] p-3">
          <p className="text-[10px] font-medium text-[#7A7368]">
            Downstream nodes
          </p>
          <p className="mt-0.5 font-mono text-base font-bold text-[#DF8B17]">
            {downstreamCount}
          </p>
        </div>
      </div>

      {details.kind === "employee" ? (
        <dl className="space-y-2 rounded-2xl border border-[#EFEAE0] bg-[#FAF8F4] p-3.5">
          <div className="flex justify-between">
            <dt className="text-[#6A645C]">Department</dt>
            <dd className="font-semibold text-[#171614]">
              {details.department}
            </dd>
          </div>
          <div className="flex justify-between">
            <dt className="text-[#6A645C]">Assigned tasks</dt>
            <dd className="font-mono font-semibold text-[#171614]">
              {details.assignedTaskCount} ({details.stalledAssignedTaskCount}{" "}
              stalled)
            </dd>
          </div>
          <div className="flex justify-between">
            <dt className="text-[#6A645C]">Pending approvals owned</dt>
            <dd className="font-mono font-semibold text-[#171614]">
              {details.pendingApprovalCount}
            </dd>
          </div>
          <div className="flex justify-between">
            <dt className="text-[#6A645C]">Downstream dependent tasks</dt>
            <dd className="font-mono font-semibold text-[#171614]">
              {details.downstreamDependentCount}
            </dd>
          </div>
          <div className="flex justify-between">
            <dt className="text-[#6A645C]">Backup coverage</dt>
            <dd
              className={`font-semibold ${
                details.hasBackup ? "text-[#115E4D]" : "text-[#A52E18]"
              }`}
            >
              {details.hasBackup ? "Assigned" : "None (SPOF risk)"}
            </dd>
          </div>
        </dl>
      ) : null}

      {details.kind === "task" ? (
        <div className="space-y-2.5">
          <dl className="space-y-2 rounded-2xl border border-[#EFEAE0] bg-[#FAF8F4] p-3.5">
            <div className="flex justify-between">
              <dt className="text-[#6A645C]">Project</dt>
              <dd className="font-semibold text-[#171614]">
                {details.projectName}
              </dd>
            </div>
            <div className="flex justify-between">
              <dt className="text-[#6A645C]">Status / Priority</dt>
              <dd className="capitalize font-semibold text-[#171614]">
                {details.status.replace("_", " ")} · {details.priority}
              </dd>
            </div>
            <div className="flex justify-between">
              <dt className="text-[#6A645C]">Blocked / Wait hours</dt>
              <dd className="font-mono font-semibold text-[#171614]">
                {details.blockedHours}h blocked · {details.approvalWaitHours}h
                wait
              </dd>
            </div>
            {details.approverName ? (
              <div className="flex justify-between">
                <dt className="text-[#6A645C]">Approver</dt>
                <dd className="font-semibold text-[#171614]">
                  {details.approverName}
                </dd>
              </div>
            ) : null}
          </dl>
          {details.blockedReason ? (
            <p className="rounded-xl border border-[#F1C9C0] bg-[#FDF1EE] px-3 py-2 text-[#A52E18]">
              <strong>Blocker:</strong> {details.blockedReason}
            </p>
          ) : null}
        </div>
      ) : null}

      {details.kind === "approval" ? (
        <div className="space-y-2.5">
          <dl className="space-y-2 rounded-2xl border border-[#EFEAE0] bg-[#FAF8F4] p-3.5">
            <div className="flex justify-between">
              <dt className="text-[#6A645C]">Approval owner</dt>
              <dd className="font-semibold text-[#171614]">
                {details.approverName} ({details.approverRole})
              </dd>
            </div>
            <div className="flex justify-between">
              <dt className="text-[#6A645C]">Waiting tasks</dt>
              <dd className="font-mono font-semibold text-[#171614]">
                {details.waitingTaskIds.length} of {details.totalApprovalTasks}
              </dd>
            </div>
            <div className="flex justify-between">
              <dt className="text-[#6A645C]">Average wait</dt>
              <dd className="font-mono font-semibold text-[#171614]">
                {details.avgWaitHours}h
              </dd>
            </div>
            <div className="flex justify-between">
              <dt className="text-[#6A645C]">Tier mix</dt>
              <dd className="font-mono font-semibold text-[#171614]">
                {details.routineCount} routine · {details.strategicCount}{" "}
                strategic
              </dd>
            </div>
          </dl>
          {details.waitingTaskTitles.length > 0 ? (
            <div>
              <p className="mb-1.5 font-mono text-[10px] font-semibold uppercase tracking-wider text-[#7A7368]">
                Currently Waiting in Queue
              </p>
              <ul className="list-disc space-y-1 pl-4 text-[#4C463E]">
                {details.waitingTaskTitles.map((title) => (
                  <li key={title}>{title}</li>
                ))}
              </ul>
            </div>
          ) : null}
        </div>
      ) : null}

      {details.kind === "project" ? (
        <dl className="space-y-2 rounded-2xl border border-[#EFEAE0] bg-[#FAF8F4] p-3.5">
          <div className="flex justify-between">
            <dt className="text-[#6A645C]">Client</dt>
            <dd className="font-semibold text-[#171614]">{details.client}</dd>
          </div>
          <div className="flex justify-between">
            <dt className="text-[#6A645C]">Due date</dt>
            <dd className="font-mono font-semibold text-[#171614]">
              {details.dueDate}
            </dd>
          </div>
          <div className="flex justify-between">
            <dt className="text-[#6A645C]">Stalled tasks</dt>
            <dd className="font-mono font-semibold text-[#171614]">
              {details.stalledTaskCount} / {details.totalTaskCount}
            </dd>
          </div>
          <div className="flex justify-between">
            <dt className="text-[#6A645C]">Total blocked hours</dt>
            <dd className="font-mono font-semibold text-[#A52E18]">
              {details.blockedHours}h
            </dd>
          </div>
          <div className="flex justify-between">
            <dt className="text-[#6A645C]">Internal dependency links</dt>
            <dd className="font-mono font-semibold text-[#171614]">
              {details.dependencyCount}
            </dd>
          </div>
        </dl>
      ) : null}

      {relatedFindings.length > 0 ? (
        <div className="space-y-2 border-t border-[#EFEAE0] pt-3">
          <p className="font-mono text-[10px] font-semibold uppercase tracking-[0.12em] text-[#7A7368]">
            Linked Bottleneck Findings ({relatedFindings.length})
          </p>
          {relatedFindings.map((finding) => (
            <button
              key={finding.id}
              type="button"
              onClick={() => onSelectFinding(finding.id)}
              className="w-full rounded-xl border border-[#EAE4D8] bg-[#FAF8F4] px-3 py-2 text-left hover:border-[#171614]"
            >
              <span className="font-mono text-[10px] font-semibold uppercase text-[#A52E18]">
                {finding.detectionRule.ruleId} · {finding.severity}
              </span>
              <p className="mt-0.5 font-semibold text-[#171614]">
                {finding.title}
              </p>
            </button>
          ))}
        </div>
      ) : null}
    </div>
  );
}

function FindingDetailsPanel({
  finding,
  onFocusTask,
  onClearFinding,
}: {
  finding: IntelligenceFinding;
  onFocusTask: (taskId: string) => void;
  onClearFinding: () => void;
}) {
  return (
    <div className="space-y-4 text-xs">
      <div className="flex items-start justify-between gap-2">
        <div>
          <span className="font-mono text-[10px] font-semibold uppercase tracking-[0.14em] text-[#A52E18]">
            {finding.detectionRule.ruleId} · {finding.severity}
          </span>
          <h3 className="font-editorial mt-1 text-xl font-semibold text-[#171614]">
            {finding.title}
          </h3>
        </div>
        <button
          type="button"
          onClick={onClearFinding}
          className="shrink-0 rounded-full border border-[#DDD6C8] px-2.5 py-1 text-[11px] font-semibold text-[#5E584F] hover:bg-[#F4F0E8]"
        >
          Clear
        </button>
      </div>

      <p className="leading-relaxed text-[#524C44]">{finding.explanation}</p>

      <div className="rounded-xl border border-[#E8E2D6] bg-[#F7F4EE] p-3 font-mono text-[11px] text-[#171614]">
        {finding.detectionRule.calculation}
      </div>

      <div>
        <p className="mb-1.5 font-mono text-[10px] font-semibold uppercase tracking-wider text-[#7A7368]">
          Affected Projects ({finding.affectedProjects.length})
        </p>
        <div className="flex flex-wrap gap-1.5">
          {finding.affectedProjects.map((project) => (
            <span
              key={project.id}
              className="rounded-full border border-[#E6E0D5] bg-[#FAF8F4] px-2.5 py-0.5 font-medium text-[#171614]"
            >
              {project.name}
            </span>
          ))}
        </div>
      </div>

      <div>
        <p className="mb-1.5 font-mono text-[10px] font-semibold uppercase tracking-wider text-[#7A7368]">
          Affected Tasks ({finding.affectedTasks.length})
        </p>
        <div className="max-h-48 space-y-1.5 overflow-y-auto pr-1">
          {finding.affectedTasks.map((task) => (
            <button
              key={task.id}
              type="button"
              onClick={() => onFocusTask(task.id)}
              className="flex w-full items-center justify-between gap-2 rounded-xl border border-[#EFEAE0] bg-[#FAF8F4] px-3 py-2 text-left hover:border-[#171614]"
            >
              <span className="truncate font-medium text-[#171614]">
                {task.title}
              </span>
              <span className="shrink-0 font-mono text-[10px] text-[#A52E18]">
                {task.blockedHours}h
              </span>
            </button>
          ))}
        </div>
      </div>
    </div>
  );
}

export function DependencyMapWorkspace(props: DependencyMapWorkspaceProps) {
  return (
    <ReactFlowProvider>
      <DependencyMapInner {...props} />
    </ReactFlowProvider>
  );
}
