import React from "react";
import { BBCard } from "@/components/ui/bb-card";
import { BBBadge } from "@/components/ui/bb-badge";
import type { OseStrategyEval, OseGate } from "@/lib/api";
import { OSE_GATE_LABELS } from "./ose-gate-labels";

function verdictTone(v: OseGate["verdict"]): "bullish" | "bearish" | "neutral" {
  if (v === "PASS") return "bullish";
  if (v === "FAIL") return "bearish";
  return "neutral";
}

function verdictLabel(v: OseGate["verdict"]): string {
  if (v === "PASS") return "Pass";
  if (v === "FAIL") return "Fail";
  return "—";
}

interface Props {
  eval: OseStrategyEval;
}

export function OseNineGateInspector({ eval: ev }: Props) {
  // If backend returned gates, use them; otherwise use UI placeholders
  const hasBackendGates = ev.gates.length > 0;

  const rows: Array<{ label: string; gate?: OseGate; isPlaceholder: boolean }> =
    hasBackendGates
      ? ev.gates.map((g, i) => ({
          label: g.gate || OSE_GATE_LABELS[i] || `Gate ${i + 1}`,
          gate: g,
          isPlaceholder: false,
        }))
      : OSE_GATE_LABELS.map((label) => ({
          label,
          gate: undefined,
          isPlaceholder: true,
        }));

  return (
    <BBCard variant="standard">
      <div className="flex flex-wrap items-center justify-between gap-2 mb-3">
        <span className="text-xs font-semibold text-slate-300 uppercase tracking-wide font-mono">
          Nine-Gate Strategy Inspector
        </span>
        <div className="flex items-center gap-2">
          {!ev.evaluation_reached && (
            <BBBadge tone="warning">Not Evaluated</BBBadge>
          )}
          {ev.evaluation_reached && ev.gate_passed && (
            <BBBadge tone="bullish">All Gates Pass</BBBadge>
          )}
          {ev.evaluation_reached && !ev.gate_passed && ev.blocking_gate && (
            <BBBadge tone="bearish">Blocked</BBBadge>
          )}
        </div>
      </div>

      {/* Skip reason when evaluation not reached */}
      {!ev.evaluation_reached && ev.skip_reason && (
        <div className="rounded-md bg-amber-400/8 border border-amber-400/20 px-3 py-2 mb-3">
          <p className="text-[10px] font-mono text-amber-400 font-semibold uppercase">
            Evaluation skipped
          </p>
          <p className="text-[11px] font-mono text-slate-400 mt-0.5">{ev.skip_reason}</p>
          {!hasBackendGates && (
            <p className="text-[10px] font-mono text-slate-600 mt-1">
              Gate labels below are UI placeholders — no backend verdicts returned.
            </p>
          )}
        </div>
      )}

      {/* Blocking gate highlight */}
      {ev.evaluation_reached && !ev.gate_passed && ev.blocking_gate && (
        <div className="rounded-md bg-red-400/8 border border-red-400/20 px-3 py-2 mb-3">
          <p className="text-[10px] font-mono text-red-400 font-semibold uppercase">First blocker</p>
          <p className="text-[11px] font-mono text-slate-300 mt-0.5">{ev.blocking_gate}</p>
          {ev.reason && (
            <p className="text-[11px] font-mono text-slate-500 mt-0.5">{ev.reason}</p>
          )}
        </div>
      )}

      {/* Gate rows */}
      <div className="space-y-1">
        {rows.map((row, idx) => {
          const verdict = row.gate?.verdict ?? "NOT_EVALUATED";
          const isBlocking =
            ev.evaluation_reached && ev.blocking_gate === row.gate?.gate;
          const isFail = verdict === "FAIL";
          const rowBg = isBlocking || isFail ? "bg-red-400/5 border-red-400/15" : "bg-transparent border-transparent";

          return (
            <div
              key={idx}
              className={`rounded-md border px-3 py-1.5 flex items-start justify-between gap-2 ${rowBg}`}
            >
              <div className="flex-1 min-w-0">
                <p className={`text-[11px] font-mono ${row.isPlaceholder ? "text-slate-600 italic" : "text-slate-300"} truncate`}>
                  {row.label}
                </p>
                {row.gate?.reason && (
                  <p className="text-[10px] font-mono text-slate-500 mt-0.5">{row.gate.reason}</p>
                )}
              </div>
              <div className="shrink-0">
                {row.isPlaceholder ? (
                  <BBBadge tone="neutral">—</BBBadge>
                ) : (
                  <BBBadge tone={verdictTone(verdict)}>{verdictLabel(verdict)}</BBBadge>
                )}
              </div>
            </div>
          );
        })}
      </div>
    </BBCard>
  );
}
