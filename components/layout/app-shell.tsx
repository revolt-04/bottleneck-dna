"use client";

import Link from "next/link";
import { usePathname } from "next/navigation";
import { useEffect, useState, type ReactNode } from "react";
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
  ShieldCheckIcon,
} from "@/components/ui/icons";
import { PRIMARY_NAV_ITEMS, UPCOMING_NAV_ITEMS } from "@/lib/navigation";

interface SidebarPulseItem {
  readonly label: string;
  readonly value: string;
}

interface AppShellProps {
  agencyName: string;
  agencyType: string;
  reportingWindowLabel: string;
  dataLabel: "Demo data" | "Live workspace";
  bottleneckCount: number;
  pulseItems: readonly SidebarPulseItem[];
  searchItems: readonly SearchableItem[];
  userDisplayName: string;
  userEmail: string;
  children: ReactNode;
}

function getInitials(name: string): string {
  const parts = name.trim().split(/\s+/).filter(Boolean);
  if (parts.length === 0) return "U";
  if (parts.length === 1) return parts[0].slice(0, 2).toUpperCase();
  return `${parts[0][0]}${parts[parts.length - 1][0]}`.toUpperCase();
}

export function AppShell({
  agencyName,
  agencyType,
  reportingWindowLabel,
  dataLabel,
  bottleneckCount,
  pulseItems,
  searchItems,
  userDisplayName,
  userEmail,
  children,
}: AppShellProps) {
  const pathname = usePathname();
  const [mobileMenuOpen, setMobileMenuOpen] = useState(false);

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

  const navContent = (
    <div className="flex h-full flex-col justify-between gap-6">
      <div className="space-y-6">
        {/* Brand Header */}
        <Link
          href="/"
          onClick={() => setMobileMenuOpen(false)}
          className="flex items-center gap-2.5 px-2 py-1"
        >
          <div className="flex h-8 w-8 shrink-0 items-center justify-center rounded-full bg-[#171614] text-[#FAF8F4]">
            <BrandDnaIcon className="h-4 w-4" />
          </div>
          <span className="truncate text-base font-bold tracking-tight text-[#171614]">
            BottleneckDNA
          </span>
        </Link>

        {/* Primary Navigation */}
        <nav aria-label="Primary navigation" className="space-y-1">
          <p className="px-3 pb-1 text-[11px] font-medium text-[#7A7368]">
            Main
          </p>
          {PRIMARY_NAV_ITEMS.map((item) => {
            const isActive =
              item.href === "/"
                ? pathname === "/"
                : pathname.startsWith(item.href);

            return (
              <Link
                key={item.href}
                href={item.href}
                onClick={() => setMobileMenuOpen(false)}
                aria-current={isActive ? "page" : undefined}
                className={`group flex items-center justify-between gap-2.5 rounded-xl px-3 py-2.5 text-sm transition-all ${
                  isActive
                    ? "bg-white font-semibold text-[#171614] shadow-[0_1px_3px_rgba(23,22,20,0.06)]"
                    : "font-medium text-[#4C463E] hover:bg-white/60 hover:text-[#171614]"
                }`}
              >
                <span className="flex min-w-0 items-center gap-2.5">
                  <NavIcon
                    name={item.icon}
                    className={`h-4 w-4 shrink-0 ${
                      isActive ? "text-[#171614]" : "text-[#7A7368]"
                    }`}
                  />
                  <span className="truncate">{item.label}</span>
                </span>
                {item.href === "/" && bottleneckCount > 0 ? (
                  <span
                    className="inline-flex h-5 min-w-5 items-center justify-center rounded-full bg-[#171614] px-1.5 font-mono text-[11px] font-semibold text-white"
                    title={`${bottleneckCount} active structural bottlenecks`}
                  >
                    {bottleneckCount}
                  </span>
                ) : null}
              </Link>
            );
          })}
        </nav>

        {/* Live Structural Pulse (mirrors Image 2's clean secondary info list) */}
        <div className="space-y-2">
          <p className="px-3 text-[11px] font-medium text-[#7A7368]">
            Agency Pulse
          </p>
          <ul className="space-y-1 px-1">
            {pulseItems.map((pulse) => (
              <li
                key={pulse.label}
                className="flex items-center justify-between gap-2 rounded-xl px-2.5 py-2 text-xs"
              >
                <span className="truncate text-[#5E584F]">{pulse.label}</span>
                <span className="shrink-0 font-mono font-semibold text-[#171614] tabular-nums">
                  {pulse.value}
                </span>
              </li>
            ))}
          </ul>
        </div>

        {/* Upcoming Modules (honest, non-clickable roadmap indicators) */}
        <div className="space-y-1" aria-label="Upcoming modules">
          <p className="px-3 pb-1 text-[11px] font-medium text-[#7A7368]">
            Upcoming
          </p>
          {UPCOMING_NAV_ITEMS.map((item) => (
            <div
              key={item.label}
              aria-disabled="true"
              className="flex items-center justify-between gap-2 rounded-xl px-3 py-2 text-xs text-[#8A8276]"
            >
              <span className="flex min-w-0 items-center gap-2.5">
                <NavIcon name={item.icon} className="h-3.5 w-3.5 shrink-0 opacity-70" />
                <span className="truncate">{item.label}</span>
              </span>
              <span className="shrink-0 rounded-full border border-[#DDD6C8] bg-[#F5F1E8] px-2 py-0.5 font-mono text-[10px] font-medium text-[#6A645C]">
                {item.phaseLabel}
              </span>
            </div>
          ))}
        </div>
      </div>

      {/* Bottom User Profile & Sign Out (Image 2 style) */}
      <div className="space-y-3 border-t border-[#DFD8CA] pt-4">
        <div className="flex items-start gap-2 rounded-xl bg-white/65 px-3 py-2.5 text-[11px] leading-relaxed text-[#5E584F]">
          <ShieldCheckIcon className="mt-0.5 h-3.5 w-3.5 shrink-0 text-[#0E5E6F]" />
          <p>
            Viewing <strong className="text-[#171614]">{agencyName}</strong> (
            {dataLabel}).
          </p>
        </div>

        <div className="flex items-center justify-between gap-2 rounded-xl px-2 py-1">
          <div className="flex min-w-0 items-center gap-2.5">
            <div className="flex h-8 w-8 shrink-0 items-center justify-center rounded-full bg-[#171614] font-editorial text-xs font-bold text-[#FAF8F4]">
              {getInitials(userDisplayName)}
            </div>
            <div className="min-w-0">
              <p className="truncate text-xs font-semibold text-[#171614]">
                {userDisplayName}
              </p>
              <p className="truncate text-[11px] text-[#6A645C]">{userEmail}</p>
            </div>
          </div>

          <form action={logoutAction}>
            <button
              type="submit"
              className="shrink-0 rounded-lg border border-[#D8D0C0] bg-white px-2.5 py-1 text-[11px] font-semibold text-[#171614] transition-colors hover:bg-[#171614] hover:text-[#FAF8F4]"
            >
              Sign out
            </button>
          </form>
        </div>
      </div>
    </div>
  );

  return (
    <div className="min-h-screen bg-[#FAF8F4] text-[#171614]">
      <a
        href="#main-content"
        className="sr-only focus:not-sr-only focus:fixed focus:left-4 focus:top-4 focus:z-50 focus:rounded-xl focus:bg-[#171614] focus:px-4 py-2 focus:text-sm focus:font-semibold focus:text-white focus:shadow-lg"
      >
        Skip to main content
      </a>

      {/* Desktop Warm-Sand Sidebar (Image 2 style) */}
      <aside className="fixed inset-y-0 left-0 z-30 hidden w-64 border-r border-[#E2DACB] bg-[#EDE7DC] px-4 py-6 lg:block">
        {navContent}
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
            <div className="flex-1 overflow-y-auto">{navContent}</div>
          </div>
        </div>
      ) : null}

      {/* Main Content Area */}
      <div className="flex min-h-screen flex-col lg:pl-64">
        <header className="sticky top-0 z-20 border-b border-[#EAE4D8] bg-[#FAF8F4]/90 backdrop-blur-md">
          <div className="mx-auto flex max-w-6xl items-center justify-between gap-3 px-4 py-3.5 sm:px-6 lg:px-8">
            <div className="flex min-w-0 flex-1 items-center gap-3">
              <button
                type="button"
                onClick={() => setMobileMenuOpen(true)}
                aria-label="Open navigation menu"
                aria-expanded={mobileMenuOpen}
                aria-controls="mobile-nav-drawer"
                className="inline-flex h-10 w-10 shrink-0 items-center justify-center rounded-xl border border-[#E5DFD3] bg-white text-[#171614] hover:bg-[#F4F0E8] lg:hidden"
              >
                <MenuIcon className="h-5 w-5" />
              </button>

              <QuickSearch items={searchItems} />
            </div>

            <div className="hidden shrink-0 items-center gap-2.5 sm:flex">
              <span className="inline-flex items-center gap-1.5 rounded-full border border-[#E5D5B5] bg-[#FDF6E7] px-3 py-1 text-xs font-semibold text-[#7A5411]">
                <span
                  className="h-1.5 w-1.5 rounded-full bg-[#DF8B17]"
                  aria-hidden="true"
                />
                {dataLabel}
              </span>
              <span className="hidden text-xs text-[#6A645C] xl:inline">
                {reportingWindowLabel}
              </span>
            </div>
          </div>
        </header>

        <main
          id="main-content"
          className="mx-auto w-full max-w-6xl flex-1 px-4 py-7 sm:px-6 lg:px-8 lg:py-9"
        >
          {children}
        </main>

        <footer className="border-t border-[#EAE4D8] bg-[#FAF8F4]">
          <div className="mx-auto flex max-w-6xl flex-col gap-1.5 px-4 py-4 text-xs text-[#6A645C] sm:flex-row sm:items-center sm:justify-between sm:px-6 lg:px-8">
            <p>
              <span className="font-semibold text-[#171614]">BOTTLENECK DNA</span>{" "}
              · {agencyType}
            </p>
            <p>
              Computed deterministically from{" "}
              <span className="font-semibold text-[#171614]">{dataLabel}</span> —
              every figure exposes its formula.
            </p>
          </div>
        </footer>
      </div>
    </div>
  );
}
