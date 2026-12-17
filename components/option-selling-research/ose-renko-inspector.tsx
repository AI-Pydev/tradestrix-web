import React from "react";
import { BBCard } from "@/components/ui/bb-card";
import { BBBadge } from "@/components/ui/bb-badge";
import type { OseRenkoState } from "@/lib/api";

function qualityTone(q: OseRenkoState["data_quality"]): "bullish" | "warning" | "bearish" {
  if (q === "VALID_RESEARCH_DATA") return "bullish";
  if (q === "DEGRADED_RESEARCH_DATA") return "warning";
  return "bearish";
}

function qualityLabel(q: OseRenkoState["data_quality"]): string {
  if (q === "VALID_RESEARCH_DATA") return "Valid";
  if (q === "DEGRADED_RESEARCH_DATA") return "Degraded";
  return "Invalid";
}

function directionLabel(d: -1 | 0 | 1): string {
  if (d === 1) return "▲ Bullish (+1)";
  if (d === -1) return "▼ Bearish (−1)";
  return "— Unset (0)";
}

function directionTone(d: -1 | 0 | 1): "bullish" | "bearish" | "neutral" {
  if (d === 1) return "bullish";
  if (d === -1) return "bearish";
  return "neutral";
}

interface Props {
  renko: OseRenkoState;
}

export function OseRenkoInspector({ renko }: Props) {
  return (
    <BBCard variant="standard">
      <div className="flex items-center justify-between mb-3">
        <span className="text-xs font-semibold text-slate-300 uppercase tracking-wide font-mono">
          Renko Inspector
        </span>
        <BBBadge tone={qualityTone(renko.data_quality)}>{qualityLabel(renko.data_quality)}</BBBadge>
      </div>

      {!renko.snapshot_ok ? (
        <div className="rounded-md bg-red-400/8 border border-red-400/20 px-3 py-2 mb-3">
          <p className="text-[11px] font-mono text-red-400 font-semibold">Snapshot unavailable</p>
          <p className="text-[11px] font-mono text-slate-400 mt-0.5">
            {renko.snapshot_denial || "Reason not provided"}
          </p>
        </div>
      ) : (
        <div className="grid grid-cols-2 gap-x-4 gap-y-2 text-[11px] font-mono mb-3">
          <span className="text-slate-500">Direction</span>
          <span>
            <BBBadge tone={directionTone(renko.last_direction)}>
              {directionLabel(renko.last_direction)}
            </BBBadge>
          </span>
          <span className="text-slate-500">Brick size</span>
          <span className="text-slate-300">{renko.brick_size} pts</span>
          <span className="text-slate-500">Last upper</span>
          <span className="text-slate-300">
            {renko.last_brick_upper > 0 ? renko.last_brick_upper.toFixed(2) : "—"}
          </span>
          <span className="text-slate-500">Last lower</span>
          <span className="text-slate-300">
            {renko.last_brick_lower > 0 ? renko.last_brick_lower.toFixed(2) : "—"}
          </span>
          <span className="text-slate-500">Anchor init</span>
          <span className={renko.anchor_initialized ? "text-green-400" : "text-slate-500"}>
            {renko.anchor_initialized ? "Yes" : "No"}
          </span>
        </div>
      )}

      {/* Degradation reasons */}
      {renko.degradation_reasons.length > 0 && (
        <div className="border-t border-amber-400/15 pt-2 space-y-1">
          <p className="text-[10px] font-mono text-amber-400 font-semibold uppercase">
            Degradation reasons
          </p>
          {renko.degradation_reasons.map((r, i) => (
            <p key={i} className="text-[10px] font-mono text-slate-500">
              · {r}
            </p>
          ))}
        </div>
      )}

      {/* Provider semantics note */}
      <p className="mt-2 text-[10px] font-mono text-slate-600">
        provider_ts_semantics=UNVERIFIED · V-05 invariant
      </p>
    </BBCard>
  );
}
