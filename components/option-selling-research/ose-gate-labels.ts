// Canonical gate labels from spread_routes.py _describe_gates() — do not reorder.
export const OSE_GATE_LABELS: readonly string[] = [
  "Gate 1 — Renko bullish direction (last_direction == +1, lookback bricks)",
  "Gate 2 — Directional confluence (BUY_CE verdict from EMA/RSI/MACD/ADX/HTF)",
  "Gate 3 — Time gate (before entry_cutoff_time)",
  "Gate 4 — Expiry selection (valid weekly/monthly expiry)",
  "Gate 5 — Lot size (catalog lot size > 0)",
  "Gate 6 — Session policy (G1-A EntryEligibility.ELIGIBLE)",
  "Gate 7 — Option chain + strike selection (delta range, bid/ask valid)",
  "Gate 8 — Minimum credit (credit >= min_credit_per_unit)",
  "Gate 9 — Risk budget (max_loss <= max_risk_per_spread)",
] as const;
