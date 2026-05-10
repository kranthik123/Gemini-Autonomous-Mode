/**
 * AUTONOMOUS MODE — Completion Metrics Repository
 *
 * CRUD for the completion_metrics table.
 * Stores snapshots of all 10 completion metrics.
 */

import Database from 'better-sqlite3';
import * as crypto from 'crypto';

// ──────────────────────────────────────────
// Types
// ──────────────────────────────────────────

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

// ──────────────────────────────────────────
// Repository
// ──────────────────────────────────────────

export class MetricsRepository {
  constructor(private db: Database.Database) {}

  record(sessionId: string, snapshot: MetricsSnapshot): MetricsRow {
    const metricId = crypto.randomUUID();
    const now = new Date().toISOString();

    const row: MetricsRow = {
      metric_id: metricId,
      session_id: sessionId,
      recorded_at: now,
      execution_pct: snapshot.executionPct,
      validation_pct: snapshot.validationPct,
      verification_pct: snapshot.verificationPct,
      dependency_pct: snapshot.dependencyPct,
      confidence_weighted_pct: snapshot.confidenceWeightedPct,
      risk_adjusted_pct: snapshot.riskAdjustedPct,
      convergence_stability_pct: snapshot.convergenceStabilityPct,
      requirement_coverage_pct: snapshot.requirementCoveragePct,
      edge_case_coverage_pct: snapshot.edgeCaseCoveragePct,
      recovery_readiness_pct: snapshot.recoveryReadinessPct,
    };

    this.db.prepare(`
      INSERT INTO completion_metrics (
        metric_id, session_id, recorded_at,
        execution_pct, validation_pct, verification_pct,
        dependency_pct, confidence_weighted_pct, risk_adjusted_pct,
        convergence_stability_pct, requirement_coverage_pct,
        edge_case_coverage_pct, recovery_readiness_pct
      ) VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?)
    `).run(
      row.metric_id, row.session_id, row.recorded_at,
      row.execution_pct, row.validation_pct, row.verification_pct,
      row.dependency_pct, row.confidence_weighted_pct, row.risk_adjusted_pct,
      row.convergence_stability_pct, row.requirement_coverage_pct,
      row.edge_case_coverage_pct, row.recovery_readiness_pct
    );

    return row;
  }

  getLatest(sessionId: string): MetricsRow | undefined {
    return this.db.prepare(
      `SELECT * FROM completion_metrics WHERE session_id = ? ORDER BY recorded_at DESC LIMIT 1`
    ).get(sessionId) as MetricsRow | undefined;
  }

  getAll(sessionId: string): MetricsRow[] {
    return this.db.prepare(
      `SELECT * FROM completion_metrics WHERE session_id = ? ORDER BY recorded_at`
    ).all(sessionId) as MetricsRow[];
  }

  /**
   * Get the last N snapshots for trend analysis.
   */
  getRecent(sessionId: string, count: number): MetricsRow[] {
    return this.db.prepare(
      `SELECT * FROM completion_metrics WHERE session_id = ? ORDER BY recorded_at DESC LIMIT ?`
    ).all(sessionId, count) as MetricsRow[];
  }

  /**
   * Check if all metrics are at 100%.
   */
  isFullyComplete(sessionId: string): boolean {
    const latest = this.getLatest(sessionId);
    if (!latest) return false;

    return (
      latest.execution_pct >= 100 &&
      latest.validation_pct >= 100 &&
      latest.verification_pct >= 100 &&
      latest.dependency_pct >= 100 &&
      latest.confidence_weighted_pct >= 100 &&
      latest.risk_adjusted_pct >= 100 &&
      latest.convergence_stability_pct >= 100 &&
      latest.requirement_coverage_pct >= 100 &&
      latest.edge_case_coverage_pct >= 100 &&
      latest.recovery_readiness_pct >= 100
    );
  }
}
