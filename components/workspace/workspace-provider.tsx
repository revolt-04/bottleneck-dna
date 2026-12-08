"use client";

import { usePathname, useRouter, useSearchParams } from "next/navigation";
import {
  createContext,
  useCallback,
  useContext,
  useMemo,
  useSyncExternalStore,
  type ReactNode,
} from "react";
import {
  defaultWorkspace,
  getWorkspace,
  isValidWorkspaceSlug,
  workspaces as demoWorkspaces,
  type WorkspaceDataset,
} from "@/lib/data/workspaces";
import type { OverviewSnapshot } from "@/lib/domain/types";
import { computeAgencyOverview } from "@/lib/engine/metrics";
import { buildActionItems, type ActionItem } from "@/lib/intelligence/actions";
import { analyzeAgencyIntelligence } from "@/lib/intelligence/metrics";
import type { IntelligenceReport } from "@/lib/intelligence/types";

const DEMO_SLUG_KEY = "bottleneck_dna_workspace_slug_v1";
const DEMO_SLUG_EVENT = "bottleneck-dna-workspace-changed";
const CUSTOM_WS_PREFIX = "bottleneck_dna_custom_workspace_v2_";
const CUSTOM_WS_EVENT = "bottleneck-dna-custom-workspace-changed";

function subscribeDemoSlug(callback: () => void): () => void {
  window.addEventListener("storage", callback);
  window.addEventListener(DEMO_SLUG_EVENT, callback);
  return () => {
    window.removeEventListener("storage", callback);
    window.removeEventListener(DEMO_SLUG_EVENT, callback);
  };
}

function subscribeCustomWorkspace(callback: () => void): () => void {
  window.addEventListener("storage", callback);
  window.addEventListener(CUSTOM_WS_EVENT, callback);
  return () => {
    window.removeEventListener("storage", callback);
    window.removeEventListener(CUSTOM_WS_EVENT, callback);
  };
}

function getClientStoredSlug(): string {
  try {
    const saved = window.localStorage.getItem(DEMO_SLUG_KEY)?.trim().toLowerCase();
    if (!saved) return defaultWorkspace.slug;
    if (saved.startsWith("custom-") || isValidWorkspaceSlug(saved)) {
      return saved;
    }
    return defaultWorkspace.slug;
  } catch {
    return defaultWorkspace.slug;
  }
}

function getServerStoredSlug(): string {
  return defaultWorkspace.slug;
}

function createEmptyLiveWorkspace(agencyName: string): WorkspaceDataset {
  const today = new Date().toISOString().slice(0, 10);
  const name = agencyName.trim() || "My Agency";
  return {
    id: "ws-live-empty",
    slug: "live-workspace",
    name,
    city: "Mumbai",
    tagline: "Live Agency Workspace",
    scenarioTag: "Live workspace",
    scenarioGuidance:
      "Connect or upload your agency data in Setup to run live bottleneck diagnostics.",
    accentColor: "#0E5E6F",
    headcount: 0,
    referenceDate: today,
    agencyId: "ws-live-empty",
    agencyName: name,
    agencyType: "Live Agency Workspace",
    teamSize: 0,
    reportingWindowLabel: "Live Workspace · IST",
    isDemo: false,
    dataLabel: "Live workspace",
    lastUpdatedIso: `${today}T00:00:00+05:30`,
    members: [],
    employees: [],
    projects: [],
    tasks: [],
    dependencies: [],
    approvals: [],
    events: [],
  };
}

export interface WorkspaceContextValue {
  readonly isAuthenticated: boolean;
  readonly needsSetup: boolean;
  readonly workspace: WorkspaceDataset;
  readonly workspaces: readonly WorkspaceDataset[];
  readonly customWorkspace: WorkspaceDataset | null;
  readonly setWorkspaceSlug: (slug: string) => void;
  readonly saveCustomWorkspace: (ws: WorkspaceDataset) => void;
  readonly buildWorkspaceHref: (path: string) => string;
  readonly overview: OverviewSnapshot;
  readonly intelligence: IntelligenceReport;
  readonly actions: readonly ActionItem[];
}

const WorkspaceContext = createContext<WorkspaceContextValue | null>(null);

export function WorkspaceProvider({
  isAuthenticated = false,
  userId = null,
  userAgencyName = "My Agency",
  initialCustomWorkspace = null,
  children,
}: {
  isAuthenticated?: boolean;
  userId?: string | null;
  userAgencyName?: string;
  initialCustomWorkspace?: WorkspaceDataset | null;
  children: ReactNode;
}) {
  const router = useRouter();
  const pathname = usePathname();
  const searchParams = useSearchParams();
  const urlSlug = searchParams.get("workspace");

  const customStorageKey = `${CUSTOM_WS_PREFIX}${userId ?? "guest"}`;

  const storedDemoSlug = useSyncExternalStore(
    subscribeDemoSlug,
    getClientStoredSlug,
    getServerStoredSlug
  );

  const customWsJson = useSyncExternalStore(
    subscribeCustomWorkspace,
    () => {
      try {
        return window.localStorage.getItem(customStorageKey) ?? "";
      } catch {
        return "";
      }
    },
    () => ""
  );

  const customWorkspace = useMemo<WorkspaceDataset | null>(() => {
    if (customWsJson) {
      try {
        const parsed = JSON.parse(customWsJson) as WorkspaceDataset;
        if (parsed && parsed.slug && Array.isArray(parsed.tasks)) {
          return parsed;
        }
      } catch {
        // Fallback to initial server workspace
      }
    }
    return initialCustomWorkspace;
  }, [customWsJson, initialCustomWorkspace]);

  const needsSetup = isAuthenticated && customWorkspace === null;

  const emptyLiveWorkspace = useMemo(
    () => createEmptyLiveWorkspace(userAgencyName),
    [userAgencyName]
  );

  // Authenticated accounts NEVER get mixed with Demo data; Demo Mode supports optional custom sandbox + 5 presets
  const allWorkspaces = useMemo<readonly WorkspaceDataset[]>(() => {
    if (isAuthenticated) {
      return customWorkspace ? [customWorkspace] : [emptyLiveWorkspace];
    }
    return customWorkspace ? [customWorkspace, ...demoWorkspaces] : demoWorkspaces;
  }, [isAuthenticated, customWorkspace, emptyLiveWorkspace]);

  const workspace = useMemo<WorkspaceDataset>(() => {
    if (isAuthenticated) {
      return customWorkspace ?? emptyLiveWorkspace;
    }
    const urlNorm = urlSlug?.trim().toLowerCase();
    if (customWorkspace && urlNorm === customWorkspace.slug) {
      return customWorkspace;
    }
    if (isValidWorkspaceSlug(urlNorm)) {
      return getWorkspace(urlNorm);
    }
    if (customWorkspace && storedDemoSlug === customWorkspace.slug) {
      return customWorkspace;
    }
    return getWorkspace(storedDemoSlug);
  }, [
    isAuthenticated,
    customWorkspace,
    emptyLiveWorkspace,
    urlSlug,
    storedDemoSlug,
  ]);

  const setWorkspaceSlug = useCallback(
    (nextSlug: string) => {
      if (isAuthenticated) return;
      const norm = nextSlug.trim().toLowerCase();
      const target =
        customWorkspace && norm === customWorkspace.slug
          ? customWorkspace
          : getWorkspace(norm);
      try {
        window.localStorage.setItem(DEMO_SLUG_KEY, target.slug);
        window.dispatchEvent(new Event(DEMO_SLUG_EVENT));
      } catch {
        // Ignore storage errors
      }

      const params = new URLSearchParams(searchParams.toString());
      params.set("workspace", target.slug);
      router.replace(`${pathname}?${params.toString()}`, { scroll: false });
    },
    [isAuthenticated, customWorkspace, pathname, router, searchParams]
  );

  const saveCustomWorkspace = useCallback(
    (ws: WorkspaceDataset) => {
      try {
        window.localStorage.setItem(customStorageKey, JSON.stringify(ws));
        window.dispatchEvent(new Event(CUSTOM_WS_EVENT));
        if (!isAuthenticated) {
          window.localStorage.setItem(DEMO_SLUG_KEY, ws.slug);
          window.dispatchEvent(new Event(DEMO_SLUG_EVENT));
        }
      } catch {
        // Ignore storage errors
      }
    },
    [customStorageKey, isAuthenticated]
  );

  const buildWorkspaceHref = useCallback(
    (path: string) => {
      if (isAuthenticated) return path;
      const [base, hash] = path.split("#");
      const [cleanPath, existingQuery] = (base ?? "/").split("?");
      const params = new URLSearchParams(existingQuery ?? "");
      params.set("workspace", workspace.slug);
      return `${cleanPath || "/"}?${params.toString()}${hash ? `#${hash}` : ""}`;
    },
    [isAuthenticated, workspace.slug]
  );

  const overview = useMemo(
    () => computeAgencyOverview(workspace),
    [workspace]
  );

  const intelligence = useMemo(
    () => analyzeAgencyIntelligence(workspace),
    [workspace]
  );

  const actions = useMemo(
    () => buildActionItems(intelligence),
    [intelligence]
  );

  const value = useMemo<WorkspaceContextValue>(
    () => ({
      isAuthenticated,
      needsSetup,
      workspace,
      workspaces: allWorkspaces,
      customWorkspace,
      setWorkspaceSlug,
      saveCustomWorkspace,
      buildWorkspaceHref,
      overview,
      intelligence,
      actions,
    }),
    [
      isAuthenticated,
      needsSetup,
      workspace,
      allWorkspaces,
      customWorkspace,
      setWorkspaceSlug,
      saveCustomWorkspace,
      buildWorkspaceHref,
      overview,
      intelligence,
      actions,
    ]
  );

  return (
    <WorkspaceContext.Provider value={value}>
      {children}
    </WorkspaceContext.Provider>
  );
}

export function useWorkspace(): WorkspaceContextValue {
  const ctx = useContext(WorkspaceContext);
  if (!ctx) {
    throw new Error("useWorkspace must be used within a WorkspaceProvider");
  }
  return ctx;
}
