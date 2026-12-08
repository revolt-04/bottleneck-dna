"use client";

import Link from "next/link";
import { usePathname } from "next/navigation";
import {
  useEffect,
  useMemo,
  useState,
  useSyncExternalStore,
  type ReactNode,
} from "react";
import { logoutAction } from "@/app/auth/actions";
import {
  QuickSearch,
  type SearchableItem,
} from "@/components/layout/quick-search";
import {
  BrandDnaIcon,
  CloseIcon,
  MenuIcon,
  NavIcon,
  SidebarToggleIcon,
} from "@/components/ui/icons";
import { useWorkspace } from "@/components/workspace/workspace-provider";
import { WorkspaceSwitcher } from "@/components/workspace/workspace-switcher";
import { formatIndianDate } from "@/lib/format";
import { PRIMARY_NAV_ITEMS } from "@/lib/navigation";

const SIDEBAR_STORAGE_KEY = "bottleneck_dna_sidebar_collapsed_v1";
const SIDEBAR_STORAGE_EVENT = "bottleneck-dna-sidebar-toggled";

function subscribeSidebarState(callback: () => void): () => void {
  window.addEventListener("storage", callback);
  window.addEventListener(SIDEBAR_STORAGE_EVENT, callback);
  return () => {
    window.removeEventListener("storage", callback);
    window.removeEventListener(SIDEBAR_STORAGE_EVENT, callback);
  };
}

function getClientSidebarCollapsed(): boolean {
  try {
    return window.localStorage.getItem(SIDEBAR_STORAGE_KEY) === "1";
  } catch {
    return false;
  }
}

function getServerSidebarCollapsed(): boolean {
  return false;
}

interface AppShellProps {
  isAuthenticated: boolean;
  userDisplayName: string;
  userEmail: string;
  children: ReactNode;
}

function getInitials(name: string): string {
  const parts = name.trim().split(/\s+/).filter(Boolean);
  if (parts.length === 0) return "U";
  if (parts.length === 1) return parts[0]!.slice(0, 2).toUpperCase();
  return `${parts[0]![0]}${parts[parts.length - 1]![0]}`.toUpperCase();
}

export function AppShell({
  isAuthenticated,
  userDisplayName,
  userEmail,
  children,
}: AppShellProps) {
  const pathname = usePathname();
  const [mobileMenuOpen, setMobileMenuOpen] = useState(false);
  const {
    needsSetup,
    workspace,
    overview,
    intelligence,
    buildWorkspaceHref,
  } = useWorkspace();

  const sidebarCollapsed = useSyncExternalStore(
    subscribeSidebarState,
    getClientSidebarCollapsed,
    getServerSidebarCollapsed
  );

  const toggleDesktopSidebar = () => {
    try {
      window.localStorage.setItem(
        SIDEBAR_STORAGE_KEY,
        sidebarCollapsed ? "0" : "1"
      );
      window.dispatchEvent(new Event(SIDEBAR_STORAGE_EVENT));
    } catch {
      // Ignore storage errors
    }
  };

  useEffect(() => {
    if (!mobileMenuOpen) return;
    const onKeyDown = (event: KeyboardEvent) => {
      if (event.key === "Escape") {
        setMobileMenuOpen(false);
      }
    };
    window.addEventListener("keydown", onKeyDown);
    return () => window.removeEventListener("keydown", onKeyDown);
  }, [mobileMenuOpen]);

  const pulseItems = useMemo(
    () => [
      {
        label: "Unique blocked tasks",
        value: `${intelligence.impact.totalBlockedTasks}/${overview.summary.activeTasks}`,
        hint: "Active tasks currently paused waiting for an approval or upstream handoff.",
      },
      {
        label: intelligence.impact.hasOverlappingIntervals
          ? "Merged blocked hrs"
          : "Unique blocked hrs",
        value: `${intelligence.impact.totalBlockedHours}h`,
        hint: "Total blocked waiting hours with overlapping waits merged so no time is double-counted.",
      },
      {
        label: "Affected projects",
        value: `${intelligence.impact.affectedProjects}/${intelligence.impact.totalProjects}`,
        hint: "Projects that have at least one stalled task or bottleneck.",
      },
      {
        label: "Capacity exposure",
        value: `${intelligence.impact.capacityExposurePct}%`,
        hint: "Share of team weekly hours currently tied up waiting on blockers.",
      },
    ],
    [intelligence, overview]
  );

  const searchItems = useMemo<SearchableItem[]>(
    () => [
      ...intelligence.findings.slice(0, 8).map((finding) => ({
        id: finding.id,
        title: `${finding.detectionRule.ruleId}: ${finding.title}`,
        subtitle: `${finding.severity} · ${finding.impact.blockedHours}h across ${finding.impact.affectedProjects} projects`,
        category: "Bottleneck" as const,
        href: buildWorkspaceHref("/intelligence"),
      })),
      ...workspace.projects.map((project) => ({
        id: project.id,
        title: project.name,
        subtitle: `${project.client} · ${project.category}`,
        category: "Project" as const,
        href: buildWorkspaceHref("/dependency-map"),
      })),
      ...workspace.tasks.slice(0, 20).map((task) => ({
        id: task.id,
        title: task.title,
        subtitle: `${task.id} · ${task.status.replace("_", " ")} (${task.blockedHours}h blocked)`,
        category: "Task" as const,
        href: buildWorkspaceHref("/data"),
      })),
    ],
    [intelligence.findings, workspace.projects, workspace.tasks, buildWorkspaceHref]
  );

  const bottleneckCount = intelligence.findings.length;

  const renderSidebarBody = (isCompact: boolean) => (
    <div className="flex h-full min-h-0 flex-col gap-4">
      <div className="min-h-0 flex-1 space-y-5 overflow-y-auto pr-0.5">
        {/* Brand Header + Collapse Toggle Button */}
        <div
          className={`flex items-center ${
            isCompact ? "flex-col gap-2.5" : "justify-between gap-2 px-1"
          }`}
        >
          <Link
            href={buildWorkspaceHref("/")}
            onClick={() => setMobileMenuOpen(false)}
            title="BottleneckDNA"
            className="flex min-w-0 items-center gap-2.5"
          >
            <div className="flex h-8 w-8 shrink-0 items-center justify-center rounded-full bg-[#171614] text-[#FAF8F4] shadow-xs">
              <BrandDnaIcon className="h-4 w-4" />
            </div>
            {!isCompact ? (
              <span className="truncate text-[15px] font-bold tracking-tight text-[#171614]">
                BottleneckDNA
              </span>
            ) : null}
          </Link>

          <button
            type="button"
            onClick={toggleDesktopSidebar}
            aria-label={isCompact ? "Expand sidebar" : "Collapse sidebar"}
            aria-expanded={!isCompact}
            title={isCompact ? "Expand sidebar" : "Collapse sidebar"}
            className="hidden h-8 w-8 shrink-0 items-center justify-center rounded-lg border border-transparent text-[#5E584F] transition-colors hover:border-[#D8D0C0] hover:bg-white/80 hover:text-[#171614] lg:inline-flex"
          >
            <SidebarToggleIcon collapsed={isCompact} className="h-4 w-4" />
          </button>
        </div>

        {/* Primary Navigation */}
        <nav aria-label="Primary navigation" className="space-y-1">
          {!isCompact ? (
            <p className="px-3 pb-1 text-[10px] font-semibold uppercase tracking-[0.12em] text-[#575148]">
              Main
            </p>
          ) : null}
          {PRIMARY_NAV_ITEMS.map((item) => {
            const isActive =
              item.href === "/"
                ? pathname === "/"
                : pathname.startsWith(item.href);
            const displayLabel =
              isAuthenticated && item.href === "/data"
                ? "Agency Data"
                : !isAuthenticated && item.href === "/setup"
                  ? "Test Custom Data"
                  : item.label;

            return (
              <Link
                key={item.href}
                href={buildWorkspaceHref(item.href)}
                onClick={() => setMobileMenuOpen(false)}
                aria-current={isActive ? "page" : undefined}
                title={
                  isCompact
                    ? `${displayLabel} — ${item.description}`
                    : item.description
                }
                className={`group relative flex items-center rounded-xl text-[13px] transition-all ${
                  isCompact
                    ? "justify-center p-2.5"
                    : "justify-between gap-2.5 px-3 py-2"
                } ${
                  isActive
                    ? "bg-white font-semibold text-[#171614] shadow-[0_1px_3px_rgba(23,22,20,0.08)]"
                    : "font-medium text-[#4C463E] hover:bg-white/65 hover:text-[#171614]"
                }`}
              >
                <span className="flex min-w-0 items-center gap-2.5">
                  <NavIcon
                    name={item.icon}
                    className={`h-4 w-4 shrink-0 ${
                      isActive ? "text-[#171614]" : "text-[#59534A]"
                    }`}
                  />
                  {!isCompact ? (
                    <span className="truncate">{displayLabel}</span>
                  ) : null}
                </span>

                {item.href === "/" && !isCompact ? (
                  <span
                    className={`inline-flex h-5 min-w-5 items-center justify-center rounded-full px-1.5 font-mono text-[10px] font-semibold ${
                      bottleneckCount > 0
                        ? "bg-[#171614] text-white"
                        : "bg-[#EDF7F3] text-[#115E4D]"
                    }`}
                    title={`${bottleneckCount} detected findings`}
                  >
                    {bottleneckCount}
                  </span>
                ) : null}

                {item.href === "/" && isCompact && bottleneckCount > 0 ? (
                  <span
                    className="absolute right-1.5 top-1.5 h-2 w-2 rounded-full bg-[#DF4B26] ring-2 ring-[#EDE7DC]"
                    aria-hidden="true"
                  />
                ) : null}
              </Link>
            );
          })}
        </nav>

        {/* Live Structural Pulse (hidden in compact rail mode) */}
        {!isCompact ? (
          <div className="space-y-1.5 border-t border-[#E1DACB] pt-4">
            <p className="px-3 text-[10px] font-semibold uppercase tracking-[0.12em] text-[#575148]">
              Agency Pulse
            </p>
            <ul className="space-y-0.5 px-1">
              {pulseItems.map((pulse) => (
                <li
                  key={pulse.label}
                  title={pulse.hint}
                  className="flex cursor-help items-center justify-between gap-2 rounded-lg px-2.5 py-1.5 text-xs transition-colors hover:bg-white/55"
                >
                  <span className="truncate text-[#5E584F]">{pulse.label}</span>
                  <span className="shrink-0 font-mono font-semibold text-[#171614] tabular-nums">
                    {pulse.value}
                  </span>
                </li>
              ))}
            </ul>
          </div>
        ) : null}
      </div>

      {/* Pinned Bottom User Profile (never clipped, single-line Sign out) */}
      <div className="shrink-0 border-t border-[#DFD8CA] pt-3">
        {isCompact ? (
          <div className="flex flex-col items-center gap-2">
            <div
              title={`${userDisplayName}${userEmail ? ` (${userEmail})` : ""}`}
              className="flex h-8 w-8 items-center justify-center rounded-full bg-[#171614] font-editorial text-xs font-bold text-[#FAF8F4]"
            >
              {getInitials(userDisplayName)}
            </div>
          </div>
        ) : (
          <div className="flex items-center justify-between gap-2 rounded-xl px-1 py-1">
            <div className="flex min-w-0 items-center gap-2.5">
              <div className="flex h-8 w-8 shrink-0 items-center justify-center rounded-full bg-[#171614] font-editorial text-xs font-bold text-[#FAF8F4]">
                {getInitials(userDisplayName)}
              </div>
              <div className="min-w-0">
                <p className="truncate text-xs font-semibold text-[#171614]">
                  {userDisplayName}
                </p>
                <p className="truncate text-[11px] text-[#6A645C]">
                  {userEmail}
                </p>
              </div>
            </div>

            {isAuthenticated ? (
              <form action={logoutAction} className="shrink-0">
                <button
                  type="submit"
                  className="whitespace-nowrap rounded-lg border border-[#D8D0C0] bg-white px-2.5 py-1 text-[11px] font-semibold text-[#171614] shadow-[0_1px_2px_rgba(23,22,20,0.04)] transition-colors hover:bg-[#171614] hover:text-[#FAF8F4]"
                >
                  Sign out
                </button>
              </form>
            ) : (
              <Link
                href="/login"
                className="shrink-0 whitespace-nowrap rounded-lg border border-[#D8D0C0] bg-white px-2.5 py-1 text-[11px] font-semibold text-[#171614] shadow-[0_1px_2px_rgba(23,22,20,0.04)] transition-colors hover:bg-[#171614] hover:text-[#FAF8F4]"
              >
                Sign in
              </Link>
            )}
          </div>
        )}
      </div>
    </div>
  );

  return (
    <div className="min-h-screen bg-[#FAF8F4] text-[#171614]">
      <a
        href="#main-content"
        className="sr-only focus:not-sr-only focus:fixed focus:left-4 focus:top-4 focus:z-50 focus:rounded-xl focus:bg-[#171614] focus:px-4 focus:py-2 focus:text-sm focus:font-semibold focus:text-white focus:shadow-lg"
      >
        Skip to main content
      </a>

      {/* Desktop Warm-Sand Collapsible Sidebar */}
      <aside
        className={`fixed inset-y-0 left-0 z-30 hidden border-r border-[#E2DACB] bg-[#EDE7DC] py-5 transition-[width,padding] duration-200 lg:block ${
          sidebarCollapsed ? "w-[72px] px-2.5" : "w-64 px-3.5"
        }`}
      >
        {renderSidebarBody(sidebarCollapsed)}
      </aside>

      {/* Mobile Drawer */}
      {mobileMenuOpen ? (
        <div
          id="mobile-nav-drawer"
          role="dialog"
          aria-modal="true"
          aria-label="Navigation menu"
          className="fixed inset-0 z-50 lg:hidden"
        >
          <div
            className="fixed inset-0 bg-[#171614]/40 backdrop-blur-xs"
            onClick={() => setMobileMenuOpen(false)}
            aria-hidden="true"
          />
          <div className="fixed inset-y-0 left-0 flex w-72 max-w-[85vw] flex-col border-r border-[#E2DACB] bg-[#EDE7DC] px-4 py-5 shadow-2xl">
            <div className="mb-2 flex justify-end">
              <button
                type="button"
                onClick={() => setMobileMenuOpen(false)}
                aria-label="Close navigation menu"
                className="inline-flex h-9 w-9 items-center justify-center rounded-xl text-[#4C463E] hover:bg-white/70 hover:text-[#171614]"
              >
                <CloseIcon className="h-5 w-5" />
              </button>
            </div>
            <div className="min-h-0 flex-1">{renderSidebarBody(false)}</div>
          </div>
        </div>
      ) : null}

      {/* Main Content Column */}
      <div
        className={`flex min-h-screen flex-col transition-[padding] duration-200 ${
          sidebarCollapsed ? "lg:pl-[72px]" : "lg:pl-64"
        }`}
      >
        <header className="sticky top-0 z-20 border-b border-[#EAE4D8] bg-[#FAF8F4]/92 backdrop-blur-md">
          <div className="mx-auto flex max-w-6xl flex-col gap-2.5 px-4 py-3 sm:flex-row sm:items-center sm:justify-between sm:gap-3 sm:px-6 lg:px-8">
            <div className="flex min-w-0 flex-1 items-center gap-2.5">
              <button
                type="button"
                onClick={() => setMobileMenuOpen(true)}
                aria-label="Open navigation menu"
                aria-expanded={mobileMenuOpen}
                aria-controls="mobile-nav-drawer"
                className="inline-flex h-9 w-9 shrink-0 items-center justify-center rounded-xl border border-[#E5DFD3] bg-white text-[#171614] hover:bg-[#F4F0E8] lg:hidden"
              >
                <MenuIcon className="h-5 w-5" />
              </button>

              <QuickSearch items={searchItems} />
            </div>

            <div className="flex shrink-0 flex-wrap items-center justify-between gap-2 sm:justify-end">
              {isAuthenticated ? (
                <>
                  <span className="inline-flex items-center gap-2 rounded-full border border-[#DDD6C8] bg-white px-3 py-1 text-xs font-semibold text-[#171614]">
                    <span
                      className="h-2 w-2 rounded-full bg-[#0E5E6F]"
                      aria-hidden="true"
                    />
                    {workspace.name}
                  </span>
                  {needsSetup ? (
                    <Link
                      href="/setup"
                      className="inline-flex items-center gap-1.5 rounded-full border border-[#C7D7F5] bg-[#EFF4FD] px-2.5 py-1 text-xs font-semibold text-[#1B4FD8] hover:bg-[#E1ECFC]"
                    >
                      Setup required →
                    </Link>
                  ) : (
                    <span className="inline-flex items-center gap-1.5 rounded-full border border-[#C2DFD5] bg-[#EDF7F3] px-2.5 py-1 text-xs font-semibold text-[#115E4D]">
                      <span
                        className="h-1.5 w-1.5 rounded-full bg-[#1B8A72]"
                        aria-hidden="true"
                      />
                      Live workspace
                    </span>
                  )}
                </>
              ) : (
                <>
                  <WorkspaceSwitcher />
                  <span className="inline-flex items-center gap-1.5 rounded-full border border-[#E5D5B5] bg-[#FDF6E7] px-2.5 py-1 text-xs font-semibold text-[#7A5411]">
                    <span
                      className="h-1.5 w-1.5 rounded-full bg-[#DF8B17]"
                      aria-hidden="true"
                    />
                    {workspace.dataLabel}
                  </span>
                </>
              )}
              <span className="hidden text-xs text-[#6A645C] xl:inline">
                {workspace.reportingWindowLabel}
              </span>
            </div>
          </div>
        </header>

        <main
          id="main-content"
          className="mx-auto w-full max-w-6xl flex-1 px-4 py-6 sm:px-6 lg:px-8 lg:py-8"
        >
          {needsSetup && pathname !== "/setup" ? (
            <div className="mx-auto max-w-xl rounded-[24px] border border-[#E6E0D5] bg-white p-8 text-center shadow-[0_2px_10px_rgba(23,22,20,0.04)]">
              <p className="font-mono text-[11px] font-semibold uppercase tracking-[0.14em] text-[#0E5E6F]">
                Welcome, {userDisplayName}
              </p>
              <h1 className="font-editorial mt-2 text-3xl font-semibold text-[#171614]">
                Set up your agency workspace
              </h1>
              <p className="mt-2 text-sm leading-relaxed text-[#5E584F]">
                Your account does not have any agency data uploaded yet. Add
                tasks manually, upload a CSV/JSON export from your PM/CRM tool,
                or push data via API to run live bottleneck diagnostics.
              </p>
              <div className="mt-6 flex flex-wrap items-center justify-center gap-3">
                <Link
                  href="/setup"
                  className="rounded-full bg-[#171614] px-5 py-2.5 text-xs font-semibold text-[#FAF8F4] hover:bg-[#2F2D29]"
                >
                  Connect or Upload Data →
                </Link>
              </div>
            </div>
          ) : (
            children
          )}
        </main>

        <footer className="border-t border-[#EAE4D8] bg-[#FAF8F4]">
          <div className="mx-auto flex max-w-6xl flex-col gap-1.5 px-4 py-4 text-xs text-[#6A645C] sm:flex-row sm:items-center sm:justify-between sm:px-6 lg:px-8">
            <p>
              <span className="font-semibold text-[#171614]">
                BOTTLENECK DNA
              </span>{" "}
              · {workspace.name}, {workspace.city} ({workspace.tagline})
            </p>
            <p>
              Computed deterministically from{" "}
              <span className="font-semibold text-[#171614]">
                {workspace.dataLabel}
              </span>{" "}
              — ref {formatIndianDate(workspace.referenceDate)} (IST).
            </p>
          </div>
        </footer>
      </div>
    </div>
  );
}
