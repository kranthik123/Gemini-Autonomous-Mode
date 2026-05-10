/**
 * AUTONOMOUS MODE — Validation Results Repository
 *
 * CRUD for validation_results table.
 * Records per-layer validation verdicts for each task.
 */

import Database from 'better-sqlite3';
import * as crypto from 'crypto';

// ──────────────────────────────────────────
// Types
// ──────────────────────────────────────────

export type ValidationVerdict = 'PASS' | 'FAIL' | 'SKIPPED' | 'NOT_APPLICABLE';

export interface ValidationResultRow {
  result_id: string;
  task_id: string;
  evidence_id: string;
  validation_layer: number;
  layer_name: string;
  verdict: ValidationVerdict;
  skip_reason: string | null;
  failure_detail: string | null;
  ran_at: string;
}

// ──────────────────────────────────────────
// Repository
// ──────────────────────────────────────────

export class ValidationRepository {
  constructor(private db: Database.Database) {}

  create(params: {
    taskId: string;
    evidenceId: string;
    validationLayer: number;
    layerName: string;
    verdict: ValidationVerdict;
    skipReason?: string;
    failureDetail?: string;
  }): ValidationResultRow {
    const resultId = crypto.randomUUID();
    const now = new Date().toISOString();

    const row: ValidationResultRow = {
      result_id: resultId,
      task_id: params.taskId,
      evidence_id: params.evidenceId,
      validation_layer: params.validationLayer,
      layer_name: params.layerName,
      verdict: params.verdict,
      skip_reason: params.skipReason ?? null,
      failure_detail: params.failureDetail ?? null,
      ran_at: now,
    };

    this.db.prepare(`
      INSERT INTO validation_results (
        result_id, task_id, evidence_id, validation_layer,
        layer_name, verdict, skip_reason, failure_detail, ran_at
      ) VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?)
    `).run(
      row.result_id, row.task_id, row.evidence_id, row.validation_layer,
      row.layer_name, row.verdict, row.skip_reason, row.failure_detail, row.ran_at
    );

    return row;
  }

  getByTask(taskId: string): ValidationResultRow[] {
    return this.db.prepare(
      `SELECT * FROM validation_results WHERE task_id = ? ORDER BY validation_layer`
    ).all(taskId) as ValidationResultRow[];
  }

  getByLayer(taskId: string, layer: number): ValidationResultRow[] {
    return this.db.prepare(
      `SELECT * FROM validation_results WHERE task_id = ? AND validation_layer = ?`
    ).all(taskId, layer) as ValidationResultRow[];
  }

  getLatestByLayer(taskId: string, layer: number): ValidationResultRow | undefined {
    return this.db.prepare(
      `SELECT * FROM validation_results WHERE task_id = ? AND validation_layer = ? ORDER BY ran_at DESC LIMIT 1`
    ).get(taskId, layer) as ValidationResultRow | undefined;
  }

  /**
   * Check if all required layers passed for a task.
   */
  allRequiredLayersPassed(taskId: string, requiredLayers: number[]): boolean {
    for (const layer of requiredLayers) {
      const latest = this.getLatestByLayer(taskId, layer);
      if (!latest || (latest.verdict !== 'PASS' && latest.verdict !== 'NOT_APPLICABLE')) {
        return false;
      }
    }
    return true;
  }

  /**
   * Get a summary of validation results for display.
   */
  getSummary(taskId: string): {
    total: number;
    passed: number;
    failed: number;
    skipped: number;
    notApplicable: number;
  } {
    const rows = this.db.prepare(`
      SELECT verdict, COUNT(*) as count
      FROM validation_results WHERE task_id = ?
      GROUP BY verdict
    `).all(taskId) as Array<{ verdict: ValidationVerdict; count: number }>;

    const summary = { total: 0, passed: 0, failed: 0, skipped: 0, notApplicable: 0 };
    for (const row of rows) {
      summary.total += row.count;
      switch (row.verdict) {
        case 'PASS': summary.passed = row.count; break;
        case 'FAIL': summary.failed = row.count; break;
        case 'SKIPPED': summary.skipped = row.count; break;
        case 'NOT_APPLICABLE': summary.notApplicable = row.count; break;
      }
    }
    return summary;
  }

  /**
   * Get all failed validations for a task (used by recovery engine).
   */
  getFailures(taskId: string): ValidationResultRow[] {
    return this.db.prepare(
      `SELECT * FROM validation_results WHERE task_id = ? AND verdict = 'FAIL' ORDER BY validation_layer`
    ).all(taskId) as ValidationResultRow[];
  }

  /**
   * Clear all validation results for a task (used when re-running after repair).
   */
  clearForTask(taskId: string): void {
    this.db.prepare(
      `DELETE FROM validation_results WHERE task_id = ?`
    ).run(taskId);
  }
}
