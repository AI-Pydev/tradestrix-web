"use client";

import { useCallback, useEffect, useRef, useState } from "react";

import { BACKEND_BASE_URL } from "@/platform/http/client";
import { buildAuthorizedHeaders, clearStoredAuthToken } from "@/lib/auth";
import type { OseLiveEvaluationResult } from "@/lib/api";
import { BBCard } from "@/components/ui/bb-card";
import { BBBadge } from "@/components/ui/bb-badge";
import { OseResearchBanner } from "@/components/option-selling-research/ose-research-banner";
import { OseFeedHealthCard } from "@/components/option-selling-research/ose-feed-health-card";
import { OseRenkoInspector } from "@/components/option-selling-research/ose-renko-inspector";
import { OseNineGateInspector } from "@/components/option-selling-research/ose-nine-gate-inspector";
import { OseSpreadCandidateCard } from "@/components/option-selling-research/ose-spread-candidate-card";
import { OseExitScenariosPanel } from "@/components/option-selling-research/ose-exit-scenarios-panel";
import { OseDiagnosticsPanel } from "@/components/option-selling-research/ose-diagnostics-panel";

type FetchState =
  | { kind: "idle" }
  | { kind: "loading" }
  | { kind: "auth" }
  | { kind: "disabled"; detail: string }
  | { kind: "unavailable"; detail: string }
  | { kind: "unsafe"; violations: string[] }
  | { kind: "error"; message: string }
  | { kind: "ready" };

// Returns null if all invariants pass; otherwise returns list of violations.
function checkSafetyInvariants(r: OseLiveEvaluationResult): string[] | null {
  const violations: string[] = [];
  if (r.NOT_EXECUTABLE !== true) violations.push("NOT_EXECUTABLE must be true");
  if (r.RESEARCH_ONLY !== true) violations.push("RESEARCH_ONLY must be true");
  if (r.authorization.research_only !== true)
    violations.push("authorization.research_only must be true");
  if (r.authorization.not_executable !== true)
    violations.push("authorization.not_executable must be true");
  if (r.authorization.autonomous_admission_authorized !== false)
    violations.push("authorization.autonomous_admission_authorized must be false");
  if (r.authorization.source_tier !== "PENDING_AUTHORIZATION")
    violations.push(`authorization.source_tier must be PENDING_AUTHORIZATION, got: ${r.authorization.source_tier}`);
  return violations.length > 0 ? violations : null;
}

export function OptionSellingResearchShell() {
  const [state, setState] = useState<FetchState>({ kind: "idle" });
  const [data, setData] = useState<OseLiveEvaluationResult | null>(null);
  const [lastFetchedAt, setLastFetchedAt] = useState<Date | null>(null);
  const [isStale, setIsStale] = useState(false);

  // Guard: never call setState after unmount
  const mountedRef = useRef(true);
  useEffect(() => {
    mountedRef.current = true;
    return () => {
      mountedRef.current = false;
    };
  }, []);

  const abortRef = useRef<AbortController | null>(null);
  const inFlightRef = useRef(false);

  const doFetch = useCallback(async () => {
    if (inFlightRef.current) return;
    inFlightRef.current = true;

    // Cancel any previous in-flight request
    abortRef.current?.abort();
    const ctrl = new AbortController();
    abortRef.current = ctrl;

    if (mountedRef.current) setState({ kind: "loading" });

    try {
      const response = await fetch(
        `${BACKEND_BASE_URL}/api/v1/option-desk/spreads/live-evaluation?max_batches=20`,
        {
          cache: "no-store",
          headers: buildAuthorizedHeaders(),
          signal: AbortSignal.any
            ? AbortSignal.any([ctrl.signal, AbortSignal.timeout(30000)])
            : ctrl.signal,
        },
      );

      if (ctrl.signal.aborted || !mountedRef.current) return;

      // 401: session expired — existing convention clears token
      if (response.status === 401) {
        clearStoredAuthToken();
        if (mountedRef.current) setState({ kind: "auth" });
        return;
      }

      // 503: could be research disabled OR generic backend unavailable
      if (response.status === 503) {
        let detail = "";
        try {
          const contentType = response.headers.get("content-type") ?? "";
          if (contentType.includes("application/json")) {
            const body = (await response.json()) as { detail?: string };
            detail = body.detail ?? "";
          } else {
            detail = await response.text();
          }
        } catch {
          detail = `HTTP 503`;
        }
        if (mountedRef.current) {
          if (detail.includes("OSE_RESEARCH_ENABLED")) {
            setState({ kind: "disabled", detail });
          } else {
            setState({ kind: "unavailable", detail: detail || "Backend returned HTTP 503" });
          }
        }
        return;
      }

      // All other non-OK responses
      if (!response.ok) {
        let detail = "";
        try {
          const contentType = response.headers.get("content-type") ?? "";
          if (contentType.includes("application/json")) {
            const body = (await response.json()) as { detail?: string };
            detail = body.detail ?? "";
          } else {
            detail = await response.text();
          }
        } catch {
          detail = "";
        }
        const msg = detail || `HTTP ${response.status} ${response.statusText}`;
        if (mountedRef.current) {
          setState({ kind: "error", message: msg });
        }
        return;
      }

      // Parse body — guard against malformed JSON
      let result: OseLiveEvaluationResult;
      try {
        result = (await response.json()) as OseLiveEvaluationResult;
      } catch {
        if (mountedRef.current) {
          setState({ kind: "error", message: "Backend returned malformed JSON" });
        }
        return;
      }

      if (ctrl.signal.aborted || !mountedRef.current) return;

      // Validate required shape (not exhaustive TypeScript, runtime check)
      if (
        typeof result !== "object" ||
        result === null ||
        !result.feed_status ||
        !result.renko_state ||
        !result.strategy_eval ||
        !result.authorization
      ) {
        if (mountedRef.current) {
          setState({
            kind: "error",
            message: "Backend response is missing required sections (feed_status / renko_state / strategy_eval / authorization)",
          });
        }
        return;
      }

      // Runtime safety-invariant check
      const violations = checkSafetyInvariants(result);
      if (violations) {
        if (mountedRef.current) {
          setState({ kind: "unsafe", violations });
          // Keep stale data visible but mark unsafe; data intentionally not updated
        }
        return;
      }

      setData(result);
      setLastFetchedAt(new Date());
      setIsStale(false);
      if (mountedRef.current) setState({ kind: "ready" });
    } catch (err: unknown) {
      if (ctrl.signal.aborted || !mountedRef.current) return;

      // Network failure, timeout (AbortError with timeout reason), or unexpected throw
      const isAbortError = err instanceof DOMException && err.name === "AbortError";
      if (isAbortError) {
        // AbortError from our ctrl.signal means unmount — already guarded above.
        // AbortError from AbortSignal.timeout means the 30s deadline was hit.
        // Either way, don't show an error if aborted; for timeout show message.
        if (ctrl.signal.aborted) return;
        if (mountedRef.current) {
          setIsStale(!!data);
          setState({ kind: "error", message: "Request timed out (30s)" });
        }
        return;
      }

      const msg =
        err instanceof Error ? err.message : "Network or server error";
      if (mountedRef.current) {
        setIsStale(!!data);
        setState({ kind: "error", message: msg });
      }
    } finally {
      inFlightRef.current = false;
    }
  }, []);

  // Abort in-flight request on unmount
  useEffect(() => {
    return () => {
      abortRef.current?.abort();
    };
  }, []);

  const isLoading = state.kind === "loading";

  return (
    <div className="min-h-screen bg-[#070B14] text-slate-200 px-4 py-6 space-y-4">
      {/* Permanent research banner — always visible */}
      <OseResearchBanner />

      {/* Page header */}
      <div className="flex flex-wrap items-center justify-between gap-3">
        <div>
          <h1 className="text-lg font-semibold text-slate-100 font-sans">
            Option Selling Research
          </h1>
          <p className="text-xs text-slate-400 font-mono mt-0.5">
            OSE-PAPER-001 · NIFTY Bull Put Credit Spread · Read-only evaluation pipeline
          </p>
        </div>
        <div className="flex items-center gap-3">
          {lastFetchedAt && (
            <span className="text-[11px] font-mono text-slate-500">
              {isStale && <span className="text-amber-400">CACHED&nbsp;</span>}
              Last refresh:{" "}
              {lastFetchedAt.toLocaleTimeString("en-IN", { hour12: false })}
            </span>
          )}
          <button
            onClick={doFetch}
            disabled={isLoading}
            className="px-3 py-1.5 rounded-lg text-xs font-mono font-semibold uppercase tracking-wide
              bg-[#1A2540] border border-slate-400/20 text-slate-300
              hover:border-blue-400/40 hover:text-blue-300
              disabled:opacity-40 disabled:cursor-not-allowed transition-colors"
          >
            {isLoading ? "Fetching…" : "Refresh"}
          </button>
        </div>
      </div>

      {/* Auth error (401) */}
      {state.kind === "auth" && (
        <BBCard variant="elevated" className="border-red-400/30">
          <p className="text-sm text-red-400 font-mono font-semibold">Session expired</p>
          <p className="text-xs text-slate-400 font-mono mt-1">
            Your session has expired. Please sign in again to continue.
          </p>
        </BBCard>
      )}

      {/* Research feature disabled (503 + OSE_RESEARCH_ENABLED in detail) */}
      {state.kind === "disabled" && (
        <BBCard variant="elevated" className="border-amber-400/30">
          <p className="text-sm text-amber-400 font-mono font-semibold">
            Research feature not enabled
          </p>
          <p className="text-xs text-slate-400 font-mono mt-1">
            OSE_RESEARCH_ENABLED is not set on the backend. Contact the backend operator.
          </p>
        </BBCard>
      )}

      {/* Generic backend unavailable (503 without research flag) */}
      {state.kind === "unavailable" && (
        <BBCard variant="elevated" className="border-red-400/25">
          <div className="flex items-center justify-between gap-2">
            <div>
              <p className="text-sm text-red-400 font-mono font-semibold">Backend unavailable</p>
              <p className="text-xs text-slate-500 font-mono mt-0.5">{state.detail}</p>
            </div>
            <BBBadge tone="bearish">503</BBBadge>
          </div>
        </BBCard>
      )}

      {/* Safety-invariant violation — suppress candidate and scenario panels */}
      {state.kind === "unsafe" && (
        <BBCard variant="elevated" className="border-red-400/50 bg-red-400/5">
          <p className="text-sm text-red-400 font-mono font-bold">
            SAFETY INVARIANT VIOLATED — response suppressed
          </p>
          <p className="text-xs text-slate-400 font-mono mt-1">
            The backend response failed mandatory research-safety checks. No candidate or
            scenario data is displayed. Do not act on this response.
          </p>
          <ul className="mt-2 space-y-0.5">
            {state.violations.map((v, i) => (
              <li key={i} className="text-[11px] font-mono text-red-400">
                · {v}
              </li>
            ))}
          </ul>
        </BBCard>
      )}

      {/* Network/parse/server error */}
      {state.kind === "error" && (
        <BBCard variant="elevated" className="border-red-400/25">
          <div className="flex items-center justify-between gap-2">
            <div>
              <p className="text-sm text-red-400 font-mono font-semibold">
                {isStale ? "Request failed — showing last cached data" : "Request failed"}
              </p>
              <p className="text-xs text-slate-500 font-mono mt-0.5">{state.message}</p>
            </div>
            <BBBadge tone="bearish">Error</BBBadge>
          </div>
        </BBCard>
      )}

      {/* Idle — no data yet */}
      {state.kind === "idle" && (
        <BBCard variant="standard">
          <p className="text-sm text-slate-400 font-mono text-center py-6">
            Press{" "}
            <span className="text-blue-400">Refresh</span>{" "}
            to run a bounded evaluation against the research Redis stream.
          </p>
        </BBCard>
      )}

      {/* Loading skeleton — first load only */}
      {state.kind === "loading" && !data && (
        <BBCard variant="standard">
          <p className="text-sm text-slate-500 font-mono text-center py-6 animate-pulse">
            Running bounded XREAD evaluation…
          </p>
        </BBCard>
      )}

      {/* Stale-data notice when data exists but current fetch errored/timed-out */}
      {isStale && data && state.kind !== "loading" && (
        <div className="rounded-md border border-amber-400/25 bg-amber-400/5 px-3 py-2">
          <p className="text-[11px] font-mono text-amber-400">
            Showing cached data from{" "}
            {lastFetchedAt?.toLocaleTimeString("en-IN", { hour12: false }) ?? "unknown"}.
            This is NOT a live observation.
          </p>
        </div>
      )}

      {/* Main content — only when data present and invariants passed */}
      {data && state.kind !== "unsafe" && (
        <div className="space-y-4">
          {/* Section A/B: Feed Health + Renko */}
          <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
            <OseFeedHealthCard feed={data.feed_status} />
            <OseRenkoInspector renko={data.renko_state} />
          </div>

          {/* Section C: Nine-Gate Inspector */}
          <OseNineGateInspector eval={data.strategy_eval} />

          {/* Sections D+E: Candidate + Exit Scenarios — only when backend provides them */}
          {data.strategy_eval.spread_candidate && (
            <div className="grid grid-cols-1 lg:grid-cols-2 gap-4">
              <OseSpreadCandidateCard candidate={data.strategy_eval.spread_candidate} />
              {data.strategy_eval.exit_scenarios && (
                <OseExitScenariosPanel scenarios={data.strategy_eval.exit_scenarios} />
              )}
            </div>
          )}

          {/* Section G: Diagnostics */}
          <OseDiagnosticsPanel
            eval={data.strategy_eval}
            auth={data.authorization}
            renko={data.renko_state}
            sessionDate={data.session_date}
            phase={data.phase}
          />
        </div>
      )}
    </div>
  );
}
