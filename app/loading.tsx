export default function RootLoading() {
  return (
    <div
      role="status"
      aria-live="assertive"
      aria-busy="true"
      aria-label="Loading..."
      className="fixed inset-0 z-[999998] flex items-center justify-center bg-slate-950/30 backdrop-blur-[2px] pointer-events-auto cursor-wait select-none touch-none"
    >
      <div className="w-14 h-14 rounded-full bg-white/95 border border-[#067779]/15 shadow-[0_12px_32px_rgba(15,23,42,0.22)] flex items-center justify-center">
        <span
          aria-hidden="true"
          className="w-7 h-7 rounded-full border-[3px] border-[#067779]/20 border-t-[#067779] animate-spin"
        />
      </div>
      <span className="sr-only">Processing, please wait...</span>
    </div>
  );
}
