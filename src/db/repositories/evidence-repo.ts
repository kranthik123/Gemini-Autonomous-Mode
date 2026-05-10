/**
 * AUTONOMOUS MODE — Evidence Repository
 *
 * CRUD for evidence_records table.
 * Enforces anti-fabrication constraint.
 */

import Database from 'better-sqlite3';
import * as crypto from 'crypto';

// ──────────────────────────────────────────
// Types
// ──────────────────────────────────────────

export type EvidenceType =
  | 'SHELL_EXIT_CODE' | 'SHELL_STDOUT' | 'SHELL_STDERR'
  | 'FILE_WRITE_CONFIRM' | 'FILE_READ_CONTENT'
  | 'TEST_RESULT' | 'STATIC_ANALYSIS' | 'BUILD_RESULT' | 'RUNTIME_LOG'
  | 'VERIFIER_VERDICT' | 'VALIDATOR_VERDICT' | 'RECOVERY_PLAN'
  | 'HUMAN_CONFIRMATION' | 'CONVERGENCE_SNAPSHOT';

export type SourceAgent =
  | 'PLANNER' | 'EXECUTOR' | 'VALIDATOR' | 'VERIFIER'
  | 'RECOVERY_AGENT' | 'CONVERGENCE_MONITOR' | 'ORCHESTRATOR' | 'HUMAN';

export type ParsedResult = 'PASS' | 'FAIL' | 'UNCERTAIN' | 'INFO';

export interface EvidenceRow {
  evidence_id: string;
  task_id: string;
  session_id: string;
  created_at: string;
  evidence_type: EvidenceType;
  source_agent: SourceAgent;
  source_tool: string | null;
  raw_output: string;
  parsed_result: ParsedResult;
  confidence: number;
  reproducible: number;
  fabricated: number;
  metadata: string | null;
}

// ──────────────────────────────────────────
// Repository
// ──────────────────────────────────────────

export class EvidenceRepository {
  constructor(private db: Database.Database) {}

  /**
   * Record a new evidence entry.
   * REJECTS any evidence marked as fabricated (anti-hallucination).
   */
  create(params: {
    taskId: string;
    sessionId: string;
    evidenceType: EvidenceType;
    sourceAgent: SourceAgent;
    sourceTool?: string;
    rawOutput: string;
    parsedResult: ParsedResult;
    confidence: number;
    reproducible: boolean;
    metadata?: Record<string, unknown>;
  }): EvidenceRow {
    const evidenceId = crypto.randomUUID();
    const now = new Date().toISOString();

    const row: EvidenceRow = {
      evidence_id: evidenceId,
      task_id: params.taskId,
      session_id: params.sessionId,
      created_at: now,
      evidence_type: params.evidenceType,
      source_agent: params.sourceAgent,
      source_tool: params.sourceTool ?? null,
      raw_output: params.rawOutput,
      parsed_result: params.parsedResult,
      confidence: Math.max(0, Math.min(1, params.confidence)),
      reproducible: params.reproducible ? 1 : 0,
      fabricated: 0, // ALWAYS 0. The CHECK constraint enforces this.
      metadata: params.metadata ? JSON.stringify(params.metadata) : null,
    };

    this.db.prepare(`
      INSERT INTO evidence_records (
        evidence_id, task_id, session_id, created_at,
        evidence_type, source_agent, source_tool,
        raw_output, parsed_result, confidence,
        reproducible, fabricated, metadata
      ) VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?)
    `).run(
      row.evidence_id, row.task_id, row.session_id, row.created_at,
      row.evidence_type, row.source_agent, row.source_tool,
      row.raw_output, row.parsed_result, row.confidence,
      row.reproducible, row.fabricated, row.metadata
    );

    return row;
  }

  get(evidenceId: string): EvidenceRow | undefined {
    return this.db.prepare(
      `SELECT * FROM evidence_records WHERE evidence_id = ?`
    ).get(evidenceId) as EvidenceRow | undefined;
  }

  getByTask(taskId: string): EvidenceRow[] {
    return this.db.prepare(
      `SELECT * FROM evidence_records WHERE task_id = ? ORDER BY created_at`
    ).all(taskId) as EvidenceRow[];
  }

  getBySession(sessionId: string): EvidenceRow[] {
    return this.db.prepare(
      `SELECT * FROM evidence_records WHERE session_id = ? ORDER BY created_at`
    ).all(sessionId) as EvidenceRow[];
  }

  getByType(taskId: string, evidenceType: EvidenceType): EvidenceRow[] {
    return this.db.prepare(
      `SELECT * FROM evidence_records WHERE task_id = ? AND evidence_type = ?`
    ).all(taskId, evidenceType) as EvidenceRow[];
  }

  getByAgent(taskId: string, sourceAgent: SourceAgent): EvidenceRow[] {
    return this.db.prepare(
      `SELECT * FROM evidence_records WHERE task_id = ? AND source_agent = ?`
    ).all(taskId, sourceAgent) as EvidenceRow[];
  }

  /**
   * Get evidence that supports a PASS verdict for a task.
   */
  getPassingEvidence(taskId: string): EvidenceRow[] {
    return this.db.prepare(
      `SELECT * FROM evidence_records WHERE task_id = ? AND parsed_result = 'PASS'`
    ).all(taskId) as EvidenceRow[];
  }

  /**
   * Get evidence that indicates FAIL for a task.
   */
  getFailingEvidence(taskId: string): EvidenceRow[] {
    return this.db.prepare(
      `SELECT * FROM evidence_records WHERE task_id = ? AND parsed_result = 'FAIL'`
    ).all(taskId) as EvidenceRow[];
  }

  /**
   * Count evidence records by result type for a task.
   */
  countByResult(taskId: string): Record<ParsedResult, number> {
    const rows = this.db.prepare(`
      SELECT parsed_result, COUNT(*) as count
      FROM evidence_records WHERE task_id = ?
      GROUP BY parsed_result
    `).all(taskId) as Array<{ parsed_result: ParsedResult; count: number }>;

    const counts: Record<string, number> = { PASS: 0, FAIL: 0, UNCERTAIN: 0, INFO: 0 };
    for (const row of rows) {
      counts[row.parsed_result] = row.count;
    }
    return counts as Record<ParsedResult, number>;
  }
}
