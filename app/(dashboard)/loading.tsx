export default function DashboardLoading() {
  return (
    <div
      role="status"
      aria-label="Loading workflow diagnostics"
      className="space-y-6 animate-pulse"
    >
      <div className="space-y-2">
        <div className="h-3 w-40 rounded-full bg-[#E6E0D5]" />
        <div className="h-9 w-72 rounded-xl bg-[#E6E0D5]" />
        <div className="h-4 w-96 max-w-full rounded-lg bg-[#EFEAE0]" />
      </div>

      <div className="grid grid-cols-1 gap-4 md:grid-cols-3">
        <div className="h-44 rounded-[22px] border border-[#E6E0D5] bg-white" />
        <div className="h-44 rounded-[22px] border border-[#E6E0D5] bg-white" />
        <div className="h-44 rounded-[22px] border border-[#E6E0D5] bg-white" />
      </div>

      <div className="h-64 rounded-[24px] border border-[#E6E0D5] bg-white" />
    </div>
  );
}
