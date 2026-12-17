import React from "react";
import { BBCard } from "@/components/ui/bb-card";
import { BBBadge } from "@/components/ui/bb-badge";
import type { OseSpreadCandidate } from "@/lib/api";

function fmtInr(v: number | null | undefined): string {
  if (v == null) return "—";
  return new Intl.NumberFormat("en-IN", {
    style: "currency",
    currency: "INR",
    maximumFractionDigits: 2,
  }).format(v);
}

function fmtNum(v: number | null | undefined, dp = 2): string {
  if (v == null) return "—";
  return v.toFixed(dp);
}

interface Props {
  candidate: OseSpreadCandidate;
}

export function OseSpreadCandidateCard({ candidate: c }: Props) {
  return (
    <BBCard variant="elevated" className="border-blue-400/20">
      <div className="flex flex-wrap items-center justify-between gap-2 mb-3">
        <span className="text-xs font-semibold text-slate-300 uppercase tracking-wide font-mono">
          Spread Candidate
        </span>
        <div className="flex items-center gap-1.5">
          <BBBadge tone="warning">Hypothetical</BBBadge>
          <BBBadge tone="neutral">Non-Executable</BBBadge>
        </div>
      </div>

      <div className="grid grid-cols-2 gap-x-4 gap-y-2 text-[11px] font-mono mb-3">
        <span className="text-slate-500">Underlying</span>
        <span className="text-slate-200">{c.underlying_symbol}</span>
        <span className="text-slate-500">Expiry</span>
        <span className="text-slate-200">{c.expiry}</span>
        <span className="text-slate-500">Type</span>
        <span className="text-slate-200">{c.spread_type}</span>
        <span className="text-slate-500">Lots</span>
        <span className="text-slate-200">{c.lots} × {c.lot_size} = {c.quantity} qty</span>
        <span className="text-slate-500">Spread width</span>
        <span className="text-slate-200">{c.spread_width} pts</span>
      </div>

      {/* Legs */}
      <div className="space-y-2 mb-3">
        <LegRow label="Short leg (SELL)" leg={c.short_leg} tone="bearish" />
        <LegRow label="Long leg (BUY)" leg={c.long_leg} tone="bullish" />
      </div>

      {/* P/L */}
      <div className="border-t border-slate-400/15 pt-3 grid grid-cols-2 gap-x-4 gap-y-2 text-[11px] font-mono">
        <span className="text-slate-500">Net credit/unit</span>
        <span className="text-green-400">{fmtNum(c.entry_credit_per_unit)} pts</span>
        <span className="text-slate-500">Net credit total</span>
        <span className="text-green-400">{fmtInr(c.entry_credit_total)}</span>
        <span className="text-slate-500">Max profit</span>
        <span className="text-green-400">{fmtInr(c.max_profit)}</span>
        <span className="text-slate-500">Max loss</span>
        <span className="text-red-400">{fmtInr(c.max_loss)}</span>
        <span className="text-slate-500">Fees estimate</span>
        <span className="text-slate-400">{fmtInr(c.fees_estimate)}</span>
      </div>

      {c.max_loss_note && (
        <p className="mt-2 text-[10px] font-mono text-slate-600">{c.max_loss_note}</p>
      )}
      {c.provenance_note && (
        <p className="mt-1 text-[10px] font-mono text-slate-600">{c.provenance_note}</p>
      )}
    </BBCard>
  );
}

function LegRow({
  label,
  leg,
  tone,
}: {
  label: string;
  leg: OseSpreadCandidate["short_leg"];
  tone: "bullish" | "bearish";
}) {
  return (
    <div className="rounded-md bg-[#0F1828] border border-slate-400/10 px-3 py-2">
      <div className="flex items-center justify-between mb-1">
        <span className="text-[10px] font-mono text-slate-400 font-semibold uppercase">{label}</span>
        <BBBadge tone={tone}>{leg.action}</BBBadge>
      </div>
      <div className="grid grid-cols-2 gap-x-4 text-[11px] font-mono">
        <span className="text-slate-500">Symbol</span>
        <span className="text-slate-300 truncate" title={leg.symbol}>{leg.symbol}</span>
        <span className="text-slate-500">Strike</span>
        <span className="text-slate-300">{leg.strike}</span>
        {leg.entry_bid != null && (
          <>
            <span className="text-slate-500">Bid</span>
            <span className="text-slate-300">{leg.entry_bid?.toFixed(2) ?? "—"}</span>
          </>
        )}
        {leg.entry_ask != null && (
          <>
            <span className="text-slate-500">Ask</span>
            <span className="text-slate-300">{leg.entry_ask?.toFixed(2) ?? "—"}</span>
          </>
        )}
      </div>
    </div>
  );
}
