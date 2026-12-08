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

const STORAGE_KEY = "bottleneck_dna_workspace_slug_v1";
const STORAGE_EVENT = "bottleneck-dna-workspace-changed";
const CUSTOM_WS_KEY = "bottleneck_dna_custom_workspace_v1";
const CUSTOM_WS_EVENT = "bottleneck-dna-custom-workspace-changed";

function subscribeWorkspaceStorage(callback: () => void): () => void {
  window.addEventListener("storage", callback);
  window.addEventListener(STORAGE_EVENT, callback);
  return () => {
    window.removeEventListener("storage", callback);
    window.removeEventListener(STORAGE_EVENT, callback);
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
    const saved = window.localStorage.getItem(STORAGE_KEY);
    return saved?.trim().toLowerCase() || defaultWorkspace.slug;
  } catch {
    return defaultWorkspace.slug;
  }
}

function getServerStoredSlug(): string {
  return defaultWorkspace.slug;
}

function getClientCustomWorkspaceJson(): string {
  try {
    return window.localStorage.getItem(CUSTOM_WS_KEY) ?? "";
  } catch {
    return "";
  }
}

function getServerCustomWorkspaceJson(): string {
  return "";
}

export interface WorkspaceContextValue {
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
  initialCustomWorkspace = null,
  children,
}: {
  initialCustomWorkspace?: WorkspaceDataset | null;
  children: ReactNode;
}) {
  const router = useRouter();
  const pathname = usePathname();
  const searchParams = useSearchParams();
  const urlSlug = searchParams.get("workspace");

  const storedSlug = useSyncExternalStore(
    subscribeWorkspaceStorage,
    getClientStoredSlug,
    getServerStoredSlug
  );

  const customWsJson = useSyncExternalStore(
    subscribeCustomWorkspace,
    getClientCustomWorkspaceJson,
    getServerCustomWorkspaceJson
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

  const allWorkspaces = useMemo<readonly WorkspaceDataset[]>(() => {
    return customWorkspace
      ? [customWorkspace, ...demoWorkspaces]
      : demoWorkspaces;
  }, [customWorkspace]);

  const activeSlug = useMemo(() => {
    const urlNorm = urlSlug?.trim().toLowerCase();
    if (urlNorm) {
      if (customWorkspace && urlNorm === customWorkspace.slug) {
        return customWorkspace.slug;
      }
      if (isValidWorkspaceSlug(urlNorm)) return urlNorm;
    }

    if (customWorkspace && storedSlug === customWorkspace.slug) {
      return customWorkspace.slug;
    }
    if (isValidWorkspaceSlug(storedSlug)) return storedSlug;
    return customWorkspace ? customWorkspace.slug : defaultWorkspace.slug;
  }, [urlSlug, storedSlug, customWorkspace]);

  const workspace = useMemo(() => {
    if (customWorkspace && activeSlug === customWorkspace.slug) {
      return customWorkspace;
    }
    return getWorkspace(activeSlug);
  }, [activeSlug, customWorkspace]);

  const setWorkspaceSlug = useCallback(
    (nextSlug: string) => {
      const target =
        customWorkspace && nextSlug === customWorkspace.slug
          ? customWorkspace
          : getWorkspace(nextSlug);
      try {
        window.localStorage.setItem(STORAGE_KEY, target.slug);
        window.dispatchEvent(new Event(STORAGE_EVENT));
      } catch {
        // Ignore storage errors
      }

      const params = new URLSearchParams(searchParams.toString());
      params.set("workspace", target.slug);
      router.replace(`${pathname}?${params.toString()}`, { scroll: false });
    },
    [customWorkspace, pathname, router, searchParams]
  );

  const saveCustomWorkspace = useCallback(
    (ws: WorkspaceDataset) => {
      try {
        window.localStorage.setItem(CUSTOM_WS_KEY, JSON.stringify(ws));
        window.localStorage.setItem(STORAGE_KEY, ws.slug);
        window.dispatchEvent(new Event(CUSTOM_WS_EVENT));
        window.dispatchEvent(new Event(STORAGE_EVENT));
      } catch {
        // Ignore storage errors
      }
    },
    []
  );

  const buildWorkspaceHref = useCallback(
    (path: string) => {
      const [base, hash] = path.split("#");
      const [cleanPath, existingQuery] = (base ?? "/").split("?");
      const params = new URLSearchParams(existingQuery ?? "");
      params.set("workspace", workspace.slug);
      return `${cleanPath || "/"}?${params.toString()}${hash ? `#${hash}` : ""}`;
    },
    [workspace.slug]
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
