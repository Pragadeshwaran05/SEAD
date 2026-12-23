export default function SubmitResearchLoading() {
  return (
    <div className="flex-1" aria-busy="true" aria-label="Loading Submit Research">
      <div className="border-b-2 border-[#087F83] bg-white px-6 py-4 lg:px-8">
        <div className="h-7 w-44 animate-pulse rounded-lg bg-[#E4EFEC]" />
        <div className="mt-2 h-4 w-96 max-w-full animate-pulse rounded bg-[#EDF2F0]" />
      </div>
      <div className="w-full px-4 py-5 sm:px-6 lg:px-7 lg:py-6">
        <div className="h-[620px] w-full animate-pulse rounded-[18px] border border-[#DCE5E2] bg-white" />
      </div>
    </div>
  );
}
