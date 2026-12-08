"use client";

import { useEffect, useRef, useState } from "react";
import { ChevronDownIcon } from "@/components/ui/icons";
import { useWorkspace } from "@/components/workspace/workspace-provider";

export function WorkspaceSwitcher() {
  const { workspace, workspaces, setWorkspaceSlug } = useWorkspace();
  const [open, setOpen] = useState(false);
  const [focusedIndex, setFocusedIndex] = useState(() =>
    Math.max(
      0,
      workspaces.findIndex((w) => w.slug === workspace.slug)
    )
  );
  const containerRef = useRef<HTMLDivElement>(null);
  const buttonRef = useRef<HTMLButtonElement>(null);

  useEffect(() => {
    if (!open) return;

    const onClickOutside = (event: MouseEvent) => {
      if (
        containerRef.current &&
        !containerRef.current.contains(event.target as Node)
      ) {
        setOpen(false);
      }
    };

    const onKeyDown = (event: KeyboardEvent) => {
      if (event.key === "Escape") {
        event.preventDefault();
        setOpen(false);
        buttonRef.current?.focus();
        return;
      }

      if (event.key === "ArrowDown") {
        event.preventDefault();
        setFocusedIndex((prev) => (prev + 1) % workspaces.length);
        return;
      }

      if (event.key === "ArrowUp") {
        event.preventDefault();
        setFocusedIndex(
          (prev) => (prev - 1 + workspaces.length) % workspaces.length
        );
        return;
      }

      if (event.key === "Enter") {
        event.preventDefault();
        const chosen = workspaces[focusedIndex];
        if (chosen) {
          setWorkspaceSlug(chosen.slug);
          setOpen(false);
          buttonRef.current?.focus();
        }
        return;
      }

      // Quick keys 1-5 when dropdown is open
      if (event.key >= "1" && event.key <= "5") {
        const idx = Number(event.key) - 1;
        const chosen = workspaces[idx];
        if (chosen) {
          event.preventDefault();
          setWorkspaceSlug(chosen.slug);
          setOpen(false);
          buttonRef.current?.focus();
        }
      }
    };

    document.addEventListener("mousedown", onClickOutside);
    window.addEventListener("keydown", onKeyDown);
    return () => {
      document.removeEventListener("mousedown", onClickOutside);
      window.removeEventListener("keydown", onKeyDown);
    };
  }, [open, focusedIndex, workspaces, setWorkspaceSlug]);

  const toggleMenu = () => {
    setOpen((prev) => {
      const next = !prev;
      if (next) {
        const currentIdx = workspaces.findIndex(
          (w) => w.slug === workspace.slug
        );
        setFocusedIndex(currentIdx >= 0 ? currentIdx : 0);
      }
      return next;
    });
  };

  return (
    <div ref={containerRef} className="relative">
      <button
        ref={buttonRef}
        type="button"
        onClick={toggleMenu}
        aria-haspopup="listbox"
        aria-expanded={open}
        aria-label={`Switch demo workspace (current: ${workspace.name})`}
        className="inline-flex max-w-[220px] items-center gap-2 rounded-full border border-[#DDD6C8] bg-white px-3 py-1.5 text-xs font-semibold text-[#171614] shadow-[0_1px_2px_rgba(23,22,20,0.04)] transition-colors hover:border-[#171614]/40 hover:bg-[#FAF8F4] sm:max-w-[260px]"
      >
        <span
          className="h-2 w-2 shrink-0 rounded-full"
          style={{ backgroundColor: workspace.accentColor }}
          aria-hidden="true"
        />
        <span className="truncate">{workspace.name}</span>
        <ChevronDownIcon
          className={`h-3.5 w-3.5 shrink-0 text-[#6A645C] transition-transform ${
            open ? "rotate-180" : ""
          }`}
        />
      </button>

      {open ? (
        <div
          role="listbox"
          aria-label="Demo workspaces"
          className="absolute right-0 top-full z-50 mt-2 w-80 max-w-[92vw] overflow-hidden rounded-2xl border border-[#E2DACB] bg-white p-1.5 shadow-xl"
        >
          <div className="flex items-center justify-between px-3 py-2 text-[10px] font-semibold uppercase tracking-[0.12em] text-[#59534A]">
            <span>Workspaces ({workspaces.length})</span>
            <span className="font-mono">Keys 1–{Math.min(workspaces.length, 5)}</span>
          </div>

          <div className="space-y-1">
            {workspaces.map((ws, idx) => {
              const isSelected = ws.slug === workspace.slug;
              const isFocused = idx === focusedIndex;

              return (
                <button
                  key={ws.slug}
                  type="button"
                  role="option"
                  aria-selected={isSelected}
                  onMouseEnter={() => setFocusedIndex(idx)}
                  onClick={() => {
                    setWorkspaceSlug(ws.slug);
                    setOpen(false);
                  }}
                  className={`flex w-full items-start justify-between gap-2.5 rounded-xl px-3 py-2.5 text-left transition-colors ${
                    isSelected
                      ? "bg-[#F4F0E8] text-[#171614]"
                      : isFocused
                        ? "bg-[#FAF8F4] text-[#171614]"
                        : "text-[#4C463E] hover:bg-[#FAF8F4]"
                  }`}
                >
                  <div className="flex min-w-0 items-start gap-2.5">
                    <span
                      className="mt-1.5 h-2 w-2 shrink-0 rounded-full"
                      style={{ backgroundColor: ws.accentColor }}
                      aria-hidden="true"
                    />
                    <div className="min-w-0">
                      <p className="truncate text-xs font-semibold text-[#171614]">
                        {ws.name}
                      </p>
                      <p className="truncate text-[10px] font-medium text-[#7A7368]">
                        {ws.city} · {ws.headcount} people
                      </p>
                      <p className="truncate text-[11px] text-[#5E584F]">
                        {ws.scenarioTag}
                      </p>
                    </div>
                  </div>

                  <div className="flex shrink-0 items-center gap-1.5">
                    <kbd className="rounded border border-[#E5DFD3] bg-white px-1.5 py-0.5 font-mono text-[10px] text-[#7A7368]">
                      {idx + 1}
                    </kbd>
                    {isSelected ? (
                      <span
                        className="text-xs font-bold text-[#171614]"
                        aria-hidden="true"
                      >
                        ✓
                      </span>
                    ) : null}
                  </div>
                </button>
              );
            })}
          </div>
        </div>
      ) : null}
    </div>
  );
}
