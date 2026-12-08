"use client";

import Link from "next/link";
import { useRouter } from "next/navigation";
import { useState, type ChangeEvent } from "react";
import { useWorkspace } from "@/components/workspace/workspace-provider";
import type { WorkspaceDataset } from "@/lib/domain/types";
import {
  buildWorkspaceFromRows,
  CAMPUS_ECOSYSTEM_CSV_TEMPLATE,
  parseCsvToWorkspace,
  parseJsonToWorkspace,
  SAMPLE_CSV_TEMPLATE,
  SAMPLE_JSON_TEMPLATE,
  type ParseImportOutcome,
  type SimpleTaskRow,
} from "@/lib/import/parser";

type SetupTab = "manual" | "upload" | "api";

interface EditableTaskRow {
  id: string;
  project: string;
  title: string;
  status: string;
  priority: string;
  assignee: string;
  role: string;
  approver: string;
  approvalTier: string;
  blockedHours: string;
  approvalWaitHours: string;
  dependsOn: string;
}

const INITIAL_MANUAL_ROWS: EditableTaskRow[] = [
  {
    id: "T-1",
    project: "Festive Launch",
    title: "Master brand visual lock",
    status: "waiting_approval",
    priority: "critical",
    assignee: "Aarav Mehta",
    role: "Senior Designer",
    approver: "Rohan Deshmukh",
    approvalTier: "strategic",
    blockedHours: "28",
    approvalWaitHours: "32",
    dependsOn: "",
  },
  {
    id: "T-2",
    project: "Festive Launch",
    title: "Social ad resizes & copy QA",
    status: "waiting_approval",
    priority: "high",
    assignee: "Neha Joshi",
    role: "Visual Designer",
    approver: "Rohan Deshmukh",
    approvalTier: "routine",
    blockedHours: "20",
    approvalWaitHours: "26",
    dependsOn: "",
  },
  {
    id: "T-3",
    project: "Festive Launch",
    title: "Campaign landing page build",
    status: "blocked",
    priority: "critical",
    assignee: "Rahul Gaikwad",
    role: "Web Lead",
    approver: "",
    approvalTier: "routine",
    blockedHours: "18",
    approvalWaitHours: "0",
    dependsOn: "T-1",
  },
];

const CAMPUS_PRESET_ROWS: EditableTaskRow[] = [
  {
    id: "C-1",
    project: "Annual TechFest",
    title: "Sponsor MoU & budget sign-off",
    status: "waiting_approval",
    priority: "critical",
    assignee: "Siddharth Patil",
    role: "Student Lead",
    approver: "Dr. Vivek Kulkarni",
    approvalTier: "strategic",
    blockedHours: "30",
    approvalWaitHours: "34",
    dependsOn: "",
  },
  {
    id: "C-2",
    project: "Annual TechFest",
    title: "Auditorium AV & safety permit",
    status: "waiting_approval",
    priority: "high",
    assignee: "Tanvi Deshpande",
    role: "Ops Coordinator",
    approver: "Dr. Vivek Kulkarni",
    approvalTier: "routine",
    blockedHours: "24",
    approvalWaitHours: "26",
    dependsOn: "",
  },
  {
    id: "C-3",
    project: "Annual TechFest",
    title: "Registration & team portal deploy",
    status: "blocked",
    priority: "critical",
    assignee: "Omkar Jadhav",
    role: "Web Lead",
    approver: "",
    approvalTier: "routine",
    blockedHours: "20",
    approvalWaitHours: "0",
    dependsOn: "C-1",
  },
  {
    id: "C-4",
    project: "Robotics Incubation",
    title: "IoT sensor kit purchase order",
    status: "waiting_approval",
    priority: "critical",
    assignee: "Pranav Shinde",
    role: "Hardware Lead",
    approver: "Dr. Vivek Kulkarni",
    approvalTier: "routine",
    blockedHours: "26",
    approvalWaitHours: "28",
    dependsOn: "",
  },
  {
    id: "C-5",
    project: "Robotics Incubation",
    title: "Prototype firmware integration",
    status: "blocked",
    priority: "high",
    assignee: "Riya Sawant",
    role: "Embedded Lead",
    approver: "",
    approvalTier: "routine",
    blockedHours: "18",
    approvalWaitHours: "0",
    dependsOn: "C-4",
  },
];

function downloadFile(filename: string, content: string, mimeType: string) {
  const blob = new Blob([content], { type: mimeType });
  const url = URL.createObjectURL(blob);
  const a = document.createElement("a");
  a.href = url;
  a.download = filename;
  a.click();
  URL.revokeObjectURL(url);
}

export function WorkspaceSetupWizard() {
  const router = useRouter();
  const { isAuthenticated, saveCustomWorkspace } = useWorkspace();

  const [tab, setTab] = useState<SetupTab>("manual");
  const [agencyName, setAgencyName] = useState("");
  const [city, setCity] = useState("Mumbai");
  const [manualRows, setManualRows] =
    useState<EditableTaskRow[]>(INITIAL_MANUAL_ROWS);

  const [uploadFilename, setUploadFilename] = useState<string | null>(null);
  const [uploadContent, setUploadContent] = useState<string>("");
  const [uploadKind, setUploadKind] = useState<"csv" | "json">("csv");

  const [apiJsonText, setApiJsonText] = useState<string>(SAMPLE_JSON_TEMPLATE);
  const [submitting, setSubmitting] = useState(false);
  const [errorMessage, setErrorMessage] = useState<string | null>(null);
  const [importWarnings, setImportWarnings] = useState<readonly string[]>([]);

  const handleFileChange = async (event: ChangeEvent<HTMLInputElement>) => {
    const file = event.target.files?.[0];
    if (!file) return;
    setErrorMessage(null);
    setUploadFilename(file.name);
    setUploadKind(file.name.toLowerCase().endsWith(".json") ? "json" : "csv");
    const text = await file.text();
    setUploadContent(text);
  };

  const applyLocalParseOutcome = (outcome: ParseImportOutcome) => {
    if (!outcome.ok) {
      setErrorMessage(outcome.error);
      return;
    }
    setImportWarnings(outcome.warnings);
    const sandboxWs: WorkspaceDataset = {
      ...outcome.workspace,
      isDemo: false,
      dataLabel: "Live workspace",
      scenarioTag: "Custom sandbox data",
    };
    saveCustomWorkspace(sandboxWs);
    router.push(`/?workspace=${encodeURIComponent(sandboxWs.slug)}`);
  };

  const submitToApi = async (body: Record<string, unknown>) => {
    setSubmitting(true);
    setErrorMessage(null);
    setImportWarnings([]);

    // No-signup Demo Sandbox Mode: run full deterministic parser locally in browser
    if (!isAuthenticated) {
      try {
        const meta = {
          agencyName:
            typeof body.agencyName === "string" && body.agencyName.trim()
              ? body.agencyName.trim()
              : "Custom Sandbox Studio",
          city:
            typeof body.city === "string" && body.city.trim()
              ? body.city.trim()
              : "Mumbai",
        };
        const outcome: ParseImportOutcome =
          typeof body.csvText === "string"
            ? parseCsvToWorkspace(body.csvText, meta)
            : typeof body.jsonText === "string"
              ? parseJsonToWorkspace(body.jsonText, meta)
              : buildWorkspaceFromRows(
                  (body.tasks as SimpleTaskRow[]) ?? [],
                  meta
                );
        applyLocalParseOutcome(outcome);
      } finally {
        setSubmitting(false);
      }
      return;
    }

    try {
      const response = await fetch("/api/workspaces", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify(body),
      });
      const data = (await response.json()) as {
        workspace?: WorkspaceDataset;
        warnings?: readonly string[];
        error?: string;
      };

      if (!response.ok || !data.workspace) {
        setErrorMessage(
          data.error ?? "Unable to import workspace data. Please check inputs."
        );
        return;
      }

      if (data.warnings?.length) {
        setImportWarnings(data.warnings);
      }
      saveCustomWorkspace(data.workspace);
      router.push(`/?workspace=${encodeURIComponent(data.workspace.slug)}`);
    } catch {
      setErrorMessage("Network error while saving workspace. Please try again.");
    } finally {
      setSubmitting(false);
    }
  };

  const handleManualSubmit = () => {
    if (!manualRows.some((r) => r.title.trim().length > 0)) {
      setErrorMessage("Enter a task title for at least one row before analyzing.");
      return;
    }
    const tasks: SimpleTaskRow[] = manualRows.map((row) => ({
      id: row.id.trim() || undefined,
      project: row.project,
      title: row.title,
      status: row.status,
      priority: row.priority,
      assignee: row.assignee,
      role: row.role,
      approver: row.approver || undefined,
      approvalTier: row.approvalTier,
      blockedHours: row.blockedHours === "" ? 0 : Number(row.blockedHours),
      approvalWaitHours:
        row.approvalWaitHours === "" ? 0 : Number(row.approvalWaitHours),
      dependsOn: row.dependsOn
        ? row.dependsOn
            .split(/[;,]/)
            .map((s) => s.trim())
            .filter(Boolean)
        : [],
    }));

    void submitToApi({
      sourceType: "manual",
      agencyName: agencyName.trim() || "My Creative Studio",
      city: city.trim() || "Mumbai",
      tasks,
    });
  };

  const handleUploadSubmit = () => {
    if (!uploadContent.trim()) {
      setErrorMessage("Choose a CSV or JSON file first.");
      return;
    }
    void submitToApi({
      sourceType: uploadKind === "json" ? "json_upload" : "csv_upload",
      agencyName: agencyName.trim() || "Imported Agency",
      city: city.trim() || "Mumbai",
      ...(uploadKind === "json"
        ? { jsonText: uploadContent }
        : { csvText: uploadContent }),
    });
  };

  const handleApiSubmit = () => {
    void submitToApi({
      sourceType: "api_sync",
      agencyName: agencyName.trim() || undefined,
      city: city.trim() || "Mumbai",
      jsonText: apiJsonText,
    });
  };

  const addManualRow = () => {
    const nextNum = manualRows.length + 1;
    setManualRows((prev) => [
      ...prev,
      {
        id: `T-${nextNum}`,
        project: prev[prev.length - 1]?.project || "Client Project",
        title: "",
        status: "in_progress",
        priority: "medium",
        assignee: "",
        role: "Team Member",
        approver: "",
        approvalTier: "routine",
        blockedHours: "0",
        approvalWaitHours: "0",
        dependsOn: "",
      },
    ]);
  };

  const updateRow = (
    index: number,
    field: keyof EditableTaskRow,
    value: string
  ) => {
    setManualRows((prev) =>
      prev.map((row, idx) => (idx === index ? { ...row, [field]: value } : row))
    );
  };

  const removeRow = (index: number) => {
    setManualRows((prev) => prev.filter((_, idx) => idx !== index));
  };

  return (
    <div className="space-y-6">
      {!isAuthenticated ? (
        <div
          role="note"
          className="flex flex-wrap items-center justify-between gap-3 rounded-2xl border border-[#C2DFD5] bg-[#EDF7F3] px-4 py-3 text-xs text-[#103D33]"
        >
          <p>
            <strong className="font-semibold">
              No-Sign-Up Custom Sandbox:{" "}
            </strong>
            Enter or upload any tasks, CSV, or JSON below to recompute all
            metrics, graphs, and simulations live in this browser.
          </p>
          <Link
            href="/signup"
            className="shrink-0 font-semibold text-[#0E5E6F] underline underline-offset-4 hover:text-[#171614]"
          >
            Create cloud account to persist →
          </Link>
        </div>
      ) : null}

      {/* Step 1: Workspace Details + 1-Click Campus & Industry Templates */}
      <section className="space-y-4 rounded-[22px] border border-[#E6E0D5] bg-white p-5">
        <div className="flex flex-wrap items-center justify-between gap-2 rounded-xl border border-[#EFEAE0] bg-[#FAF8F4] px-3.5 py-2.5 text-xs">
          <span className="font-semibold text-[#171614]">
            Quick-fill sample dataset:
          </span>
          <div className="flex flex-wrap gap-2">
            <button
              type="button"
              onClick={() => {
                setTab("manual");
                setAgencyName("NMIET Innovation & TechFest Cell");
                setCity("Pune");
                setManualRows(CAMPUS_PRESET_ROWS);
                setErrorMessage(null);
              }}
              className="rounded-full border border-[#0E5E6F]/30 bg-[#EFF7F9] px-3 py-1 font-semibold text-[#0E5E6F] transition-colors hover:bg-[#0E5E6F] hover:text-white"
            >
              Load Campus Ecosystem Sample
            </button>
            <button
              type="button"
              onClick={() => {
                setTab("manual");
                setAgencyName("Khar Creative Collective");
                setCity("Mumbai");
                setManualRows(INITIAL_MANUAL_ROWS);
                setErrorMessage(null);
              }}
              className="rounded-full border border-[#DDD6C8] bg-white px-3 py-1 font-semibold text-[#171614] transition-colors hover:border-[#171614]"
            >
              Load Industry Studio Sample
            </button>
          </div>
        </div>

        <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
          <div>
            <label
              htmlFor="setup-agency-name"
              className="mb-1.5 block text-xs font-semibold text-[#171614]"
            >
              Agency / Workspace Name
            </label>
            <input
              id="setup-agency-name"
              type="text"
              value={agencyName}
              onChange={(e) => setAgencyName(e.target.value)}
              placeholder="e.g. Khar Creative Collective"
              className="w-full rounded-xl border border-[#DDD6C8] bg-[#FAF8F4] px-3.5 py-2 text-sm text-[#171614] focus:border-[#171614] focus:bg-white focus:outline-none"
            />
          </div>
          <div>
            <label
              htmlFor="setup-city"
              className="mb-1.5 block text-xs font-semibold text-[#171614]"
            >
              City / Region
            </label>
            <input
              id="setup-city"
              type="text"
              value={city}
              onChange={(e) => setCity(e.target.value)}
              placeholder="Mumbai"
              className="w-full rounded-xl border border-[#DDD6C8] bg-[#FAF8F4] px-3.5 py-2 text-sm text-[#171614] focus:border-[#171614] focus:bg-white focus:outline-none"
            />
          </div>
        </div>
      </section>

      {/* Step 2: Choose Input Method */}
      <section className="rounded-[22px] border border-[#E6E0D5] bg-white p-5">
        <div
          role="tablist"
          aria-label="Data source options"
          className="flex flex-wrap gap-2 border-b border-[#EFEAE0] pb-4"
        >
          {(
            [
              {
                id: "manual",
                label: "1. Manual / Unstructured Entry",
                desc: "For teams tracking work in WhatsApp, sheets, or ad-hoc lists",
              },
              {
                id: "upload",
                label: "2. Upload CSV / JSON Export",
                desc: "Export from Asana, Jira, ClickUp, Linear, Trello, or Excel",
              },
              {
                id: "api",
                label: "3. Connect CRM / PM Tool via API",
                desc: "Push JSON directly to our REST ingestion endpoint",
              },
            ] as const
          ).map((item) => {
            const active = tab === item.id;
            return (
              <button
                key={item.id}
                id={`setup-tab-${item.id}`}
                type="button"
                role="tab"
                aria-selected={active}
                aria-controls={`setup-panel-${item.id}`}
                onClick={() => {
                  setTab(item.id);
                  setErrorMessage(null);
                }}
                className={`flex-1 rounded-2xl border px-4 py-3 text-left transition-all ${
                  active
                    ? "border-[#171614] bg-[#171614] text-[#FAF8F4]"
                    : "border-[#E6E0D5] bg-[#FAF8F4] text-[#171614] hover:border-[#171614]/40"
                }`}
              >
                <p className="text-xs font-semibold">{item.label}</p>
                <p
                  className={`mt-0.5 text-[11px] ${
                    active ? "text-[#DDD6C8]" : "text-[#6A645C]"
                  }`}
                >
                  {item.desc}
                </p>
              </button>
            );
          })}
        </div>

        {errorMessage ? (
          <div
            role="alert"
            className="mt-4 rounded-xl border border-[#F1C9C0] bg-[#FDF1EE] px-4 py-2.5 text-xs font-medium text-[#A52E18]"
          >
            {errorMessage}
          </div>
        ) : null}

        {importWarnings.length > 0 ? (
          <div
            role="status"
            className="mt-4 rounded-xl border border-[#E9D7B0] bg-[#FDF6E7] px-4 py-2.5 text-xs text-[#7A5411]"
          >
            <p className="font-semibold">Import cleanup notes:</p>
            <ul className="mt-1 list-disc pl-4">
              {importWarnings.map((w) => (
                <li key={w}>{w}</li>
              ))}
            </ul>
          </div>
        ) : null}

        {/* Tab 1: Manual Row Builder */}
        {tab === "manual" ? (
          <div
            id="setup-panel-manual"
            role="tabpanel"
            aria-labelledby="setup-tab-manual"
            className="mt-5 space-y-4"
          >
            <div className="flex flex-wrap items-center justify-between gap-2">
              <p className="text-xs text-[#5E584F]">
                Enter your active tasks, who owns them, who approves them, and
                any blocked hours.
              </p>
              <button
                type="button"
                onClick={addManualRow}
                className="rounded-full border border-[#DDD6C8] bg-[#FAF8F4] px-3 py-1 text-xs font-semibold text-[#171614] hover:bg-[#EFEAE0]"
              >
                + Add task row
              </button>
            </div>

            <div className="overflow-x-auto">
              <table className="min-w-full border-separate border-spacing-y-2 text-left text-xs">
                <thead>
                  <tr className="text-[10px] font-semibold uppercase tracking-wider text-[#575148]">
                    <th scope="col" className="px-1.5">ID</th>
                    <th scope="col" className="px-1.5">Project</th>
                    <th scope="col" className="px-1.5">Task Title</th>
                    <th scope="col" className="px-1.5">Status</th>
                    <th scope="col" className="px-1.5">Assignee</th>
                    <th scope="col" className="px-1.5">Approver</th>
                    <th scope="col" className="px-1.5">Blocked Hrs</th>
                    <th scope="col" className="px-1.5">Depends On</th>
                    <th scope="col" className="px-1.5">
                      <span className="sr-only">Actions</span>
                    </th>
                  </tr>
                </thead>
                <tbody>
                  {manualRows.map((row, idx) => (
                    <tr key={`${row.id}-${idx}`}>
                      <td className="px-1">
                        <input
                          aria-label={`Row ${idx + 1} task ID`}
                          value={row.id}
                          onChange={(e) => updateRow(idx, "id", e.target.value)}
                          className="w-14 rounded-lg border border-[#DDD6C8] bg-[#FAF8F4] px-2 py-1.5 font-mono text-xs"
                        />
                      </td>
                      <td className="px-1">
                        <input
                          aria-label={`Row ${idx + 1} project`}
                          value={row.project}
                          onChange={(e) =>
                            updateRow(idx, "project", e.target.value)
                          }
                          placeholder="Project"
                          className="w-32 rounded-lg border border-[#DDD6C8] bg-[#FAF8F4] px-2 py-1.5 text-xs"
                        />
                      </td>
                      <td className="px-1">
                        <input
                          aria-label={`Row ${idx + 1} task title`}
                          value={row.title}
                          onChange={(e) =>
                            updateRow(idx, "title", e.target.value)
                          }
                          placeholder="Task name"
                          className="w-44 rounded-lg border border-[#DDD6C8] bg-[#FAF8F4] px-2 py-1.5 text-xs"
                        />
                      </td>
                      <td className="px-1">
                        <select
                          aria-label={`Row ${idx + 1} status`}
                          value={row.status}
                          onChange={(e) =>
                            updateRow(idx, "status", e.target.value)
                          }
                          className="rounded-lg border border-[#DDD6C8] bg-[#FAF8F4] px-2 py-1.5 text-xs"
                        >
                          <option value="waiting_approval">
                            Waiting approval
                          </option>
                          <option value="blocked">Blocked</option>
                          <option value="in_progress">In progress</option>
                          <option value="queued">Queued</option>
                          <option value="completed">Completed</option>
                        </select>
                      </td>
                      <td className="px-1">
                        <input
                          aria-label={`Row ${idx + 1} assignee`}
                          value={row.assignee}
                          onChange={(e) =>
                            updateRow(idx, "assignee", e.target.value)
                          }
                          placeholder="Name"
                          className="w-28 rounded-lg border border-[#DDD6C8] bg-[#FAF8F4] px-2 py-1.5 text-xs"
                        />
                      </td>
                      <td className="px-1">
                        <input
                          aria-label={`Row ${idx + 1} approver`}
                          value={row.approver}
                          onChange={(e) =>
                            updateRow(idx, "approver", e.target.value)
                          }
                          placeholder="Optional"
                          className="w-28 rounded-lg border border-[#DDD6C8] bg-[#FAF8F4] px-2 py-1.5 text-xs"
                        />
                      </td>
                      <td className="px-1">
                        <input
                          aria-label={`Row ${idx + 1} blocked hours`}
                          type="number"
                          min={0}
                          value={row.blockedHours}
                          onChange={(e) =>
                            updateRow(idx, "blockedHours", e.target.value)
                          }
                          className="w-16 rounded-lg border border-[#DDD6C8] bg-[#FAF8F4] px-2 py-1.5 font-mono text-xs"
                        />
                      </td>
                      <td className="px-1">
                        <input
                          aria-label={`Row ${idx + 1} depends on task ID`}
                          value={row.dependsOn}
                          onChange={(e) =>
                            updateRow(idx, "dependsOn", e.target.value)
                          }
                          placeholder="e.g. T-1"
                          className="w-20 rounded-lg border border-[#DDD6C8] bg-[#FAF8F4] px-2 py-1.5 font-mono text-xs"
                        />
                      </td>
                      <td className="px-1">
                        {manualRows.length > 1 ? (
                          <button
                            type="button"
                            onClick={() => removeRow(idx)}
                            aria-label={`Remove row ${idx + 1}`}
                            className="rounded-lg px-2 py-1 text-xs text-[#A52E18] hover:bg-[#FDF1EE]"
                          >
                            ×
                          </button>
                        ) : null}
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>

            <div className="flex justify-end pt-2">
              <button
                type="button"
                disabled={submitting}
                onClick={handleManualSubmit}
                className="rounded-full bg-[#171614] px-5 py-2.5 text-xs font-semibold text-[#FAF8F4] transition-colors hover:bg-[#2F2D29] disabled:opacity-50"
              >
                {submitting
                  ? "Analyzing workspace..."
                  : "Save & Analyze Workspace →"}
              </button>
            </div>
          </div>
        ) : null}

        {/* Tab 2: CSV / JSON File Upload */}
        {tab === "upload" ? (
          <div
            id="setup-panel-upload"
            role="tabpanel"
            aria-labelledby="setup-tab-upload"
            className="mt-5 space-y-4"
          >
            <div className="flex flex-wrap items-center justify-between gap-2">
              <p className="text-xs text-[#5E584F]">
                Export your tasks from Asana, Jira, ClickUp, Linear, Trello, or
                Excel as CSV or JSON and upload below.
              </p>
              <div className="flex flex-wrap gap-2">
                <button
                  type="button"
                  onClick={() =>
                    downloadFile(
                      "bottleneck-dna-campus-template.csv",
                      CAMPUS_ECOSYSTEM_CSV_TEMPLATE,
                      "text/csv"
                    )
                  }
                  className="rounded-full border border-[#0E5E6F]/30 bg-[#EFF7F9] px-3 py-1 text-xs font-semibold text-[#0E5E6F] hover:bg-[#0E5E6F] hover:text-white"
                >
                  Campus CSV Template
                </button>
                <button
                  type="button"
                  onClick={() =>
                    downloadFile(
                      "bottleneck-dna-template.csv",
                      SAMPLE_CSV_TEMPLATE,
                      "text/csv"
                    )
                  }
                  className="rounded-full border border-[#DDD6C8] bg-[#FAF8F4] px-3 py-1 text-xs font-semibold text-[#171614] hover:bg-[#EFEAE0]"
                >
                  Industry CSV Template
                </button>
                <button
                  type="button"
                  onClick={() =>
                    downloadFile(
                      "bottleneck-dna-template.json",
                      SAMPLE_JSON_TEMPLATE,
                      "application/json"
                    )
                  }
                  className="rounded-full border border-[#DDD6C8] bg-[#FAF8F4] px-3 py-1 text-xs font-semibold text-[#171614] hover:bg-[#EFEAE0]"
                >
                  Download JSON Template
                </button>
              </div>
            </div>

            <label className="flex cursor-pointer flex-col items-center justify-center rounded-2xl border-2 border-dashed border-[#DDD6C8] bg-[#FAF8F4] p-8 text-center transition-colors hover:border-[#171614]">
              <input
                type="file"
                accept=".csv,.json,text/csv,application/json"
                onChange={handleFileChange}
                className="sr-only"
              />
              <p className="text-sm font-semibold text-[#171614]">
                {uploadFilename
                  ? `Selected: ${uploadFilename}`
                  : "Click to choose a .csv or .json file"}
              </p>
              <p className="mt-1 text-xs text-[#6A645C]">
                Supports common column headers: title/summary, project, status,
                assignee, approver, blocked_hours, depends_on.
              </p>
            </label>

            <div className="flex justify-end">
              <button
                type="button"
                disabled={submitting || !uploadContent}
                onClick={handleUploadSubmit}
                className="rounded-full bg-[#171614] px-5 py-2.5 text-xs font-semibold text-[#FAF8F4] transition-colors hover:bg-[#2F2D29] disabled:opacity-50"
              >
                {submitting
                  ? "Importing & analyzing..."
                  : "Upload & Analyze Workspace →"}
              </button>
            </div>
          </div>
        ) : null}

        {/* Tab 3: REST API / Webhook Connection */}
        {tab === "api" ? (
          <div
            id="setup-panel-api"
            role="tabpanel"
            aria-labelledby="setup-tab-api"
            className="mt-5 space-y-4"
          >
            <div className="rounded-2xl border border-[#E8E2D6] bg-[#F7F4EE] p-4 text-xs">
              <p className="font-mono text-[11px] font-semibold text-[#171614]">
                POST /api/workspaces
              </p>
              <p className="mt-1 text-[#5E584F]">
                Push tasks from Jira, Asana, ClickUp, HubSpot, or Zoho CRM via
                Make/Zapier/webhook using the JSON schema below, or test a
                payload directly right here.
              </p>
            </div>

            <div>
              <label
                htmlFor="setup-api-json"
                className="mb-1.5 block text-xs font-semibold text-[#171614]"
              >
                JSON Payload (editable — sends live POST /api/workspaces)
              </label>
              <textarea
                id="setup-api-json"
                rows={11}
                value={apiJsonText}
                onChange={(e) => setApiJsonText(e.target.value)}
                className="w-full rounded-xl border border-[#DDD6C8] bg-[#FAF8F4] p-3 font-mono text-xs text-[#171614] focus:border-[#171614] focus:bg-white focus:outline-none"
              />
            </div>

            <div className="flex justify-end">
              <button
                type="button"
                disabled={submitting}
                onClick={handleApiSubmit}
                className="rounded-full bg-[#171614] px-5 py-2.5 text-xs font-semibold text-[#FAF8F4] transition-colors hover:bg-[#2F2D29] disabled:opacity-50"
              >
                {submitting
                  ? "Sending to /api/workspaces..."
                  : "Send Payload & Analyze →"}
              </button>
            </div>
          </div>
        ) : null}
      </section>
    </div>
  );
}
