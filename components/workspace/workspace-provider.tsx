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
  workspaces,
  type WorkspaceDataset,
} from "@/lib/data/workspaces";
import type { OverviewSnapshot } from "@/lib/domain/types";
import { computeAgencyOverview } from "@/lib/engine/metrics";
import { buildActionItems, type ActionItem } from "@/lib/intelligence/actions";
import { analyzeAgencyIntelligence } from "@/lib/intelligence/metrics";
import type { IntelligenceReport } from "@/lib/intelligence/types";

const STORAGE_KEY = "bottleneck_dna_workspace_slug_v1";
const STORAGE_EVENT = "bottleneck-dna-workspace-changed";

function subscribeWorkspaceStorage(callback: () => void): () => void {
  window.addEventListener("storage", callback);
  window.addEventListener(STORAGE_EVENT, callback);
  return () => {
    window.removeEventListener("storage", callback);
    window.removeEventListener(STORAGE_EVENT, callback);
  };
}

function getClientStoredSlug(): string {
  try {
    const saved = window.localStorage.getItem(STORAGE_KEY);
    return isValidWorkspaceSlug(saved)
      ? saved!.trim().toLowerCase()
      : defaultWorkspace.slug;
  } catch {
    return defaultWorkspace.slug;
  }
}

function getServerStoredSlug(): string {
  return defaultWorkspace.slug;
}

export interface WorkspaceContextValue {
  readonly workspace: WorkspaceDataset;
  readonly workspaces: readonly WorkspaceDataset[];
  readonly setWorkspaceSlug: (slug: string) => void;
  readonly buildWorkspaceHref: (path: string) => string;
  readonly overview: OverviewSnapshot;
  readonly intelligence: IntelligenceReport;
  readonly actions: readonly ActionItem[];
}

const WorkspaceContext = createContext<WorkspaceContextValue | null>(null);

export function WorkspaceProvider({ children }: { children: ReactNode }) {
  const router = useRouter();
  const pathname = usePathname();
  const searchParams = useSearchParams();
  const urlSlug = searchParams.get("workspace");

  const storedSlug = useSyncExternalStore(
    subscribeWorkspaceStorage,
    getClientStoredSlug,
    getServerStoredSlug
  );

  const activeSlug = isValidWorkspaceSlug(urlSlug)
    ? urlSlug!.trim().toLowerCase()
    : storedSlug;

  const workspace = useMemo(() => getWorkspace(activeSlug), [activeSlug]);

  const setWorkspaceSlug = useCallback(
    (nextSlug: string) => {
      const target = getWorkspace(nextSlug);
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
    [pathname, router, searchParams]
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
    // eslint-disable-next-line react-hooks/exhaustive-deps
    [workspace.slug]
  );

  const intelligence = useMemo(
    () => analyzeAgencyIntelligence(workspace),
    // eslint-disable-next-line react-hooks/exhaustive-deps
    [workspace.slug]
  );

  const actions = useMemo(
    () => buildActionItems(intelligence),
    // eslint-disable-next-line react-hooks/exhaustive-deps
    [workspace.slug, intelligence]
  );

  const value = useMemo<WorkspaceContextValue>(
    () => ({
      workspace,
      workspaces,
      setWorkspaceSlug,
      buildWorkspaceHref,
      overview,
      intelligence,
      actions,
    }),
    [
      workspace,
      setWorkspaceSlug,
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
