export default function ResearcherDashboardLoading() {
  return (
    <div className="space-y-6 p-6 lg:p-8">
      <div className="h-40 animate-pulse rounded-2xl bg-[#087F83]/15" />
      <div className="grid grid-cols-2 gap-4 xl:grid-cols-7">
        {[0, 1, 2, 3, 4, 5, 6].map((i) => (
          <div key={i} className="h-24 animate-pulse rounded-2xl bg-white border border-[#DCE5E2]" />
        ))}
      </div>
    </div>
  );
}
