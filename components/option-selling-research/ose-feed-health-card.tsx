import React from "react";
import { BBCard } from "@/components/ui/bb-card";
import { BBBadge } from "@/components/ui/bb-badge";
import type { OseFeedStatus } from "@/lib/api";

function freshnessTone(v: OseFeedStatus["tick_freshness"]): "bullish" | "bearish" | "warning" {
  if (v === "FRESH") return "bullish";
  if (v === "STALE") return "warning";
  return "bearish";
}

function continuityTone(v: OseFeedStatus["replay_continuity"]): "bullish" | "warning" | "bearish" {
  if (v === "COMPLETE") return "bullish";
  if (v === "PARTIAL") return "warning";
  return "warning";
}

function fmtAge(ms: number): string {
  if (ms < 0) return "—";
  if (ms < 60_000) return `${(ms / 1000).toFixed(0)}s`;
  return `${(ms / 60_000).toFixed(1)}m`;
}

interface Props {
  feed: OseFeedStatus;
}

export function OseFeedHealthCard({ feed }: Props) {
  const hasError = feed.error_code && feed.error_code !== "" && feed.error_code !== "NONE";

  return (
    <BBCard variant="standard">
      <div className="flex items-center justify-between mb-3">
        <span className="text-xs font-semibold text-slate-300 uppercase tracking-wide font-mono">
          Feed Health
        </span>
        <div className="flex items-center gap-1.5">
          <BBBadge tone={freshnessTone(feed.tick_freshness)}>{feed.tick_freshness}</BBBadge>
          <BBBadge tone={continuityTone(feed.replay_continuity)}>
            {feed.replay_continuity}
          </BBBadge>
        </div>
      </div>

      <div className="grid grid-cols-2 gap-x-4 gap-y-2 text-[11px] font-mono">
        <Row label="Instrument" value={feed.instrument_key} />
        <Row label="Source" value={feed.source_classification} />
        <Row label="Stream key" value={feed.stream_key} />
        <Row label="Tick age" value={fmtAge(feed.tick_age_ms)} />
        <Row label="Accepted" value={String(feed.ticks_accepted)} />
        <Row label="Rejected" value={String(feed.ticks_rejected)} />
        <Row label="Entries read" value={String(feed.entries_read)} />
        <Row label="Filtered out" value={String(feed.entries_filtered_out)} />
        <Row label="Batches" value={String(feed.batches_read)} />
        <Row label="Gap events" value={String(feed.gap_events)} />
        <Row label="Stale events" value={String(feed.stale_events)} />
        <Row label="Feed gen" value={feed.feed_generation_label || "—"} />
      </div>

      {/* Continuity note */}
      {feed.replay_continuity !== "COMPLETE" && (
        <p className="mt-3 text-[10px] font-mono text-amber-400/80 border-t border-amber-400/15 pt-2">
          Continuity {feed.replay_continuity}: clean-start required (start_id=&quot;0&quot;) for VALID_RESEARCH_DATA.
        </p>
      )}

      {/* Error display — no raw Redis URL */}
      {hasError && (
        <div className="mt-3 border-t border-red-400/20 pt-2 space-y-1">
          <p className="text-[10px] font-mono text-red-400 font-semibold">{feed.error_code}</p>
          <p className="text-[10px] font-mono text-slate-500 break-words">{feed.error_detail}</p>
        </div>
      )}
    </BBCard>
  );
}

function Row({ label, value }: { label: string; value: string }) {
  return (
    <>
      <span className="text-slate-500">{label}</span>
      <span className="text-slate-300 truncate" title={value}>
        {value}
      </span>
    </>
  );
}
