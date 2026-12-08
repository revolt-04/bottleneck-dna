"use client";

import Link from "next/link";

interface ErrorBoundaryProps {
  error: Error & { digest?: string };
  reset: () => void;
}

export default function GlobalError({ reset }: ErrorBoundaryProps) {
  return (
    <div className="mx-auto max-w-lg rounded-[24px] border border-[#F1C9C0] bg-white p-8 text-center shadow-[0_1px_3px_rgba(23,22,20,0.04)]">
      <p className="font-mono text-xs font-semibold uppercase tracking-[0.14em] text-[#A52E18]">
        Unexpected Error
      </p>
      <h1 className="font-editorial mt-2 text-2xl font-semibold text-[#171614]">
        Unable to compute agency overview
      </h1>
      <p className="mt-2 text-sm text-[#6A645C]">
        Something went wrong while rendering this view. No workspace data was
        modified.
      </p>
      <div className="mt-6 flex items-center justify-center gap-3">
        <button
          type="button"
          onClick={() => reset()}
          className="rounded-full bg-[#171614] px-4 py-2 text-xs font-semibold text-[#FAF8F4] hover:bg-[#2F2D29]"
        >
          Try again
        </button>
        <Link
          href="/"
          className="rounded-full border border-[#DDD6C8] bg-white px-4 py-2 text-xs font-semibold text-[#171614] hover:bg-[#F4F0E8]"
        >
          Return to Overview
        </Link>
      </div>
    </div>
  );
}
