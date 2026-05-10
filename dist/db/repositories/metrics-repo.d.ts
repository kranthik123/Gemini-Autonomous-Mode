/**
 * AUTONOMOUS MODE — Completion Metrics Repository
 *
 * CRUD for the completion_metrics table.
 * Stores snapshots of all 10 completion metrics.
 */
import Database from 'better-sqlite3';
export interface MetricsRow {
    metric_id: string;
    session_id: string;
    recorded_at: string;
    execution_pct: number;
    validation_pct: number;
    verification_pct: number;
    dependency_pct: number;
    confidence_weighted_pct: number;
    risk_adjusted_pct: number;
    convergence_stability_pct: number;
    requirement_coverage_pct: number;
    edge_case_coverage_pct: number;
    recovery_readiness_pct: number;
}
export interface MetricsSnapshot {
    executionPct: number;
    validationPct: number;
    verificationPct: number;
    dependencyPct: number;
    confidenceWeightedPct: number;
    riskAdjustedPct: number;
    convergenceStabilityPct: number;
    requirementCoveragePct: number;
    edgeCaseCoveragePct: number;
    recoveryReadinessPct: number;
}
export declare class MetricsRepository {
    private db;
    constructor(db: Database.Database);
    record(sessionId: string, snapshot: MetricsSnapshot): MetricsRow;
    getLatest(sessionId: string): MetricsRow | undefined;
    getAll(sessionId: string): MetricsRow[];
    /**
     * Get the last N snapshots for trend analysis.
     */
    getRecent(sessionId: string, count: number): MetricsRow[];
    /**
     * Check if all metrics are at 100%.
     */
    isFullyComplete(sessionId: string): boolean;
}
//# sourceMappingURL=metrics-repo.d.ts.map