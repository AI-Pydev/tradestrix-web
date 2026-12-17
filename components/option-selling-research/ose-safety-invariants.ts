import type { OseLiveEvaluationResult } from "@/lib/api";

// Returns null if all 6 research safety invariants pass; otherwise returns violations.
export function checkSafetyInvariants(r: OseLiveEvaluationResult): string[] | null {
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
    violations.push(
      `authorization.source_tier must be PENDING_AUTHORIZATION, got: ${r.authorization.source_tier}`,
    );
  return violations.length > 0 ? violations : null;
}
