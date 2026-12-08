"use client";

import { useId, useState } from "react";

interface InfoHintProps {
  /** Short plain-English explanation shown on hover, focus, or click. */
  text: string;
  /** Accessible label for the trigger button (e.g., "Explain capacity exposure"). */
  label: string;
  /** Horizontal alignment of the popover relative to the icon. */
  align?: "left" | "right" | "center";
}

/**
 * Lightweight, keyboard-accessible plain-English explanation button.
 * Opens on hover, keyboard focus, or click/tap (mobile-friendly).
 */
export function InfoHint({
  text,
  label,
  align = "center",
}: InfoHintProps) {
  const [open, setOpen] = useState(false);
  const tooltipId = useId();

  const alignClass =
    align === "left"
      ? "left-0"
      : align === "right"
        ? "right-0"
        : "left-1/2 -translate-x-1/2";

  return (
    <span
      className="relative inline-flex items-center align-middle"
      onMouseEnter={() => setOpen(true)}
      onMouseLeave={() => setOpen(false)}
    >
      <button
        type="button"
        aria-label={label}
        aria-expanded={open}
        aria-describedby={open ? tooltipId : undefined}
        onClick={(e) => {
          e.preventDefault();
          e.stopPropagation();
          setOpen((prev) => !prev);
        }}
        onFocus={() => setOpen(true)}
        onBlur={() => setOpen(false)}
        className="inline-flex h-4 w-4 items-center justify-center rounded-full border border-[#D8D0C0] bg-[#FAF8F4] font-mono text-[10px] font-bold text-[#6A645C] transition-colors hover:border-[#171614] hover:bg-[#171614] hover:text-[#FAF8F4] focus:outline-none focus:ring-2 focus:ring-[#171614]/30"
      >
        ?
      </button>

      {open ? (
        <span
          id={tooltipId}
          role="tooltip"
          className={`pointer-events-none absolute bottom-full z-50 mb-2 w-60 rounded-xl border border-[#2F2C27] bg-[#171614] px-3 py-2 text-[11px] font-normal leading-relaxed text-[#FAF8F4] shadow-lg ${alignClass}`}
        >
          {text}
        </span>
      ) : null}
    </span>
  );
}
