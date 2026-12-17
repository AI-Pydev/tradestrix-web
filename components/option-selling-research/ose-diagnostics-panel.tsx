import React from "react";
import { BBCard } from "@/components/ui/bb-card";
import { BBBadge } from "@/components/ui/bb-badge";
import type { OseStrategyEval, OseAuthorization, OseRenkoState } from "@/lib/api";

interface Props {
  eval: OseStrategyEval;
  auth: OseAuthorization;
  renko: OseRenkoState;
  sessionDate: string;
  phase: string;
}

export function OseDiagnosticsPanel({ eval: ev, auth, renko, sessionDate, phase }: Props) {
  return (
    <BBCard variant="compact">
      <div className="flex flex-wrap items-center justify-between gap-2 mb-3">
        <span className="text-xs font-semibold text-slate-400 uppercase tracking-wide font-mono">
          Diagnostics
        </span>
        <div className="flex items-center gap-1.5">
          <BBBadge tone="neutral">{phase}</BBBadge>
          <BBBadge tone="neutral">{sessionDate}</BBBadge>
        </div>
      </div>

      {/* Authorization invariants — always visible */}
      <div className="grid grid-cols-2 gap-x-4 gap-y-1.5 text-[11px] font-mono mb-3">
        <span className="text-slate-500">Source tier</span>
        <span className="text-amber-400">{auth.source_tier}</span>
        <span className="text-slate-500">Provider TS semantics</span>
        <span className="text-amber-400">{auth.provider_ts_semantics}</span>
        <span className="text-slate-500">Autonomous admission</span>
        <span className="text-red-400">{String(auth.autonomous_admission_authorized)}</span>
        <span className="text-slate-500">Research only</span>
        <span className="text-slate-300">{String(auth.research_only)}</span>
        <span className="text-slate-500">Not executable</span>
        <span className="text-slate-300">{String(auth.not_executable)}</span>
      </div>

      {auth.display_eligibility_note && (
        <p className="text-[10px] font-mono text-slate-500 mb-3 border-l-2 border-amber-400/30 pl-2">
          {auth.display_eligibility_note}
        </p>
      )}

      {/* Strategy eval summary */}
      <div className="grid grid-cols-2 gap-x-4 gap-y-1.5 text-[11px] font-mono mb-3">
        <span className="text-slate-500">Evaluation reached</span>
        <span className={ev.evaluation_reached ? "text-green-400" : "text-slate-400"}>
          {String(ev.evaluation_reached)}
        </span>
        <span className="text-slate-500">Skip reason</span>
        <span className="text-slate-400 truncate" title={ev.skip_reason || "—"}>
          {ev.skip_reason || "—"}
        </span>
        <span className="text-slate-500">Gate passed</span>
        <span className={ev.gate_passed ? "text-green-400" : "text-slate-400"}>
          {String(ev.gate_passed)}
        </span>
        <span className="text-slate-500">Blocking gate</span>
        <span className="text-slate-400 truncate" title={ev.blocking_gate ?? "—"}>
          {ev.blocking_gate ?? "—"}
        </span>
        <span className="text-slate-500">Data quality</span>
        <span className="text-slate-300">{renko.data_quality}</span>
      </div>

      {/* Raw diagnostics collapsible — no Redis URL */}
      <details className="group">
        <summary className="cursor-pointer text-[10px] font-mono text-slate-600 hover:text-slate-400 select-none">
          Raw evaluation note ▸
        </summary>
        <div className="mt-2 rounded-md bg-[#040810] border border-slate-400/10 px-3 py-2">
          <p className="text-[10px] font-mono text-slate-500 whitespace-pre-wrap break-words">
            {ev.note || "(no note)"}
          </p>
        </div>
      </details>
    </BBCard>
  );
}
