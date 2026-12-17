import React from "react";
import { BBCard } from "@/components/ui/bb-card";
import { BBBadge } from "@/components/ui/bb-badge";
import type { OseExitScenarios, OseExitScenario } from "@/lib/api";

function fmtInr(v: number): string {
  return new Intl.NumberFormat("en-IN", {
    style: "currency",
    currency: "INR",
    maximumFractionDigits: 2,
  }).format(v);
}

interface Props {
  scenarios: OseExitScenarios;
}

export function OseExitScenariosPanel({ scenarios }: Props) {
  return (
    <BBCard variant="elevated" className="border-blue-400/20">
      <div className="flex flex-wrap items-center justify-between gap-2 mb-3">
        <span className="text-xs font-semibold text-slate-300 uppercase tracking-wide font-mono">
          Exit Scenarios
        </span>
        <BBBadge tone="warning">Simulated</BBBadge>
      </div>

      {scenarios.note && (
        <p className="text-[10px] font-mono text-slate-500 mb-3">{scenarios.note}</p>
      )}

      <div className="space-y-2">
        <ScenarioRow label="Take Profit" scenario={scenarios.tp} />
        <ScenarioRow label="Stop Loss" scenario={scenarios.sl} />
        <ScenarioRow label="End of Day" scenario={scenarios.eod} />
      </div>
    </BBCard>
  );
}

function ScenarioRow({ label, scenario }: { label: string; scenario: OseExitScenario }) {
  const isWin = scenario.outcome === "WIN";
  return (
    <div className="rounded-md bg-[#0F1828] border border-slate-400/10 px-3 py-2">
      <div className="flex items-center justify-between mb-1.5">
        <span className="text-[11px] font-mono font-semibold text-slate-300">{label}</span>
        <BBBadge tone={isWin ? "bullish" : "bearish"}>{scenario.outcome}</BBBadge>
      </div>
      <div className="grid grid-cols-2 gap-x-4 text-[11px] font-mono">
        <span className="text-slate-500">Trigger</span>
        <span className="text-slate-300">{scenario.trigger}</span>
        <span className="text-slate-500">Exit debit/unit</span>
        <span className="text-slate-300">{scenario.exit_debit_per_unit.toFixed(2)} pts</span>
        <span className="text-slate-500">Simulated P/L</span>
        <span className={isWin ? "text-green-400" : "text-red-400"}>
          {fmtInr(scenario.simulated_pnl)}
        </span>
      </div>
    </div>
  );
}
