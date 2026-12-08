import type { WorkspaceDataset } from "../../domain/types.ts";
import { CHAIN_REACTION_WORKSPACE } from "./chain-reaction.ts";
import { FOUNDER_FUNNEL_WORKSPACE } from "./founder-funnel.ts";
import { HEALTHY_CONTROL_WORKSPACE } from "./healthy-control.ts";
import { REPEATED_BLOCKING_WORKSPACE } from "./repeated-blocking.ts";
import { SINGLE_POINT_OF_FAILURE_WORKSPACE } from "./single-point-of-failure.ts";

export type { WorkspaceDataset };

export const workspaces: readonly WorkspaceDataset[] = [
  FOUNDER_FUNNEL_WORKSPACE,
  SINGLE_POINT_OF_FAILURE_WORKSPACE,
  REPEATED_BLOCKING_WORKSPACE,
  CHAIN_REACTION_WORKSPACE,
  HEALTHY_CONTROL_WORKSPACE,
];

export const defaultWorkspace: WorkspaceDataset = FOUNDER_FUNNEL_WORKSPACE;

export function getWorkspace(slug: string | null | undefined): WorkspaceDataset {
  if (!slug) return defaultWorkspace;
  const normalized = slug.trim().toLowerCase();
  return (
    workspaces.find((ws) => ws.slug === normalized) ?? defaultWorkspace
  );
}

export function isValidWorkspaceSlug(slug: string | null | undefined): boolean {
  if (!slug) return false;
  const normalized = slug.trim().toLowerCase();
  return workspaces.some((ws) => ws.slug === normalized);
}
