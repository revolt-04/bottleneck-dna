import Link from "next/link";

export default function NotFound() {
  return (
    <div className="mx-auto max-w-lg rounded-[24px] border border-[#E6E0D5] bg-white p-8 text-center shadow-[0_1px_3px_rgba(23,22,20,0.04)]">
      <p className="font-mono text-xs font-semibold uppercase tracking-[0.14em] text-[#7A7368]">
        404
      </p>
      <h1 className="font-editorial mt-2 text-2xl font-semibold text-[#171614]">
        Page not found
      </h1>
      <p className="mt-2 text-sm text-[#6A645C]">
        The requested route does not exist in this workspace.
      </p>
      <div className="mt-6">
        <Link
          href="/"
          className="inline-flex rounded-full bg-[#171614] px-4 py-2 text-xs font-semibold text-[#FAF8F4] hover:bg-[#2F2D29]"
        >
          Go to Overview Dashboard
        </Link>
      </div>
    </div>
  );
}
