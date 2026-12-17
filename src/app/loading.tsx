export default function Loading() {
  return (
    <div className="fixed inset-x-0 top-0 z-50 h-0.5 overflow-hidden bg-transparent" aria-hidden="true">
      <div className="h-full w-1/3 animate-pulse bg-[#22F08C] shadow-[0_0_12px_#22F08C]" />
    </div>
  );
}
