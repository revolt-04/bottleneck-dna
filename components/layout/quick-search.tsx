"use client";

import Link from "next/link";
import { useEffect, useMemo, useRef, useState } from "react";

export interface SearchableItem {
  readonly id: string;
  readonly title: string;
  readonly subtitle: string;
  readonly category: "Bottleneck" | "Project" | "Task";
  readonly href: string;
}

interface QuickSearchProps {
  items: readonly SearchableItem[];
}

export function QuickSearch({ items }: QuickSearchProps) {
  const [query, setQuery] = useState("");
  const [isOpen, setIsOpen] = useState(false);
  const containerRef = useRef<HTMLDivElement>(null);
  const inputRef = useRef<HTMLInputElement>(null);

  useEffect(() => {
    const onKeyDown = (event: KeyboardEvent) => {
      if ((event.metaKey || event.ctrlKey) && event.key.toLowerCase() === "k") {
        event.preventDefault();
        inputRef.current?.focus();
        setIsOpen(true);
      } else if (event.key === "Escape") {
        setIsOpen(false);
        inputRef.current?.blur();
      }
    };

    const onClickOutside = (event: MouseEvent) => {
      if (
        containerRef.current &&
        !containerRef.current.contains(event.target as Node)
      ) {
        setIsOpen(false);
      }
    };

    window.addEventListener("keydown", onKeyDown);
    document.addEventListener("mousedown", onClickOutside);
    return () => {
      window.removeEventListener("keydown", onKeyDown);
      document.removeEventListener("mousedown", onClickOutside);
    };
  }, []);

  const results = useMemo(() => {
    const normalized = query.trim().toLowerCase();
    if (!normalized) return items.slice(0, 5);
    return items
      .filter(
        (item) =>
          item.title.toLowerCase().includes(normalized) ||
          item.subtitle.toLowerCase().includes(normalized) ||
          item.category.toLowerCase().includes(normalized)
      )
      .slice(0, 7);
  }, [items, query]);

  return (
    <div ref={containerRef} className="relative w-full max-w-xl">
      <div className="flex items-center gap-2.5 rounded-2xl border border-[#E5DFD3] bg-white px-3.5 py-2 shadow-[0_1px_2px_rgba(23,22,20,0.03)] transition-colors focus-within:border-[#171614]/40">
        <svg
          viewBox="0 0 24 24"
          fill="none"
          stroke="currentColor"
          strokeWidth={1.8}
          strokeLinecap="round"
          strokeLinejoin="round"
          className="h-4 w-4 shrink-0 text-[#7A7368]"
          aria-hidden="true"
        >
          <circle cx="11" cy="11" r="7" />
          <path d="m20 20-3.5-3.5" />
        </svg>
        <input
          ref={inputRef}
          type="search"
          value={query}
          onFocus={() => setIsOpen(true)}
          onChange={(event) => {
            setQuery(event.target.value);
            setIsOpen(true);
          }}
          placeholder="Search bottlenecks, projects, or tasks..."
          aria-label="Search bottlenecks, projects, or tasks"
          className="w-full bg-transparent text-sm text-[#171614] placeholder:text-[#8E877B] focus:outline-none"
        />
        <kbd className="hidden shrink-0 items-center rounded-lg border border-[#E5DFD3] bg-[#F6F2EA] px-2 py-0.5 font-mono text-[11px] font-medium text-[#5E584F] sm:inline-flex">
          Ctrl K
        </kbd>
      </div>

      {isOpen ? (
        <div
          role="listbox"
          aria-label="Search results"
          className="absolute left-0 right-0 top-full z-40 mt-2 overflow-hidden rounded-2xl border border-[#E5DFD3] bg-white shadow-lg"
        >
          {results.length === 0 ? (
            <p className="px-4 py-4 text-xs text-[#6A645C]">
              No matching records in Demo data for &ldquo;{query}&rdquo;.
            </p>
          ) : (
            <ul className="divide-y divide-[#F0EBE1]">
              {results.map((item) => (
                <li key={item.id}>
                  <Link
                    href={item.href}
                    onClick={() => setIsOpen(false)}
                    className="flex items-center justify-between gap-3 px-4 py-2.5 transition-colors hover:bg-[#F7F4EE]"
                  >
                    <div className="min-w-0">
                      <p className="truncate text-sm font-medium text-[#171614]">
                        {item.title}
                      </p>
                      <p className="truncate text-xs text-[#6A645C]">
                        {item.subtitle}
                      </p>
                    </div>
                    <span className="shrink-0 rounded-full border border-[#E5DFD3] bg-[#F7F4EE] px-2.5 py-0.5 text-[11px] font-medium text-[#4D473F]">
                      {item.category}
                    </span>
                  </Link>
                </li>
              ))}
            </ul>
          )}
        </div>
      ) : null}
    </div>
  );
}
