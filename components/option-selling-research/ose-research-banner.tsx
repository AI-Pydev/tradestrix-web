import React from "react";

export function OseResearchBanner() {
  return (
    <div className="rounded-lg border border-amber-400/30 bg-amber-400/8 px-4 py-2.5 flex flex-wrap items-center gap-3">
      <span className="inline-flex items-center gap-1.5 text-[10px] font-mono font-bold uppercase tracking-widest text-amber-400">
        <span className="w-1.5 h-1.5 rounded-full bg-amber-400 animate-pulse" />
        Research Only
      </span>
      <span className="text-[10px] font-mono font-bold uppercase tracking-widest text-red-400">
        Not Executable
      </span>
      <span className="text-[11px] text-slate-400 font-mono flex-1 min-w-0">
        No spread is opened. No broker orders. <span className="text-slate-500">autonomous_admission_authorized=false · source_tier=PENDING_AUTHORIZATION</span>
      </span>
    </div>
  );
}
