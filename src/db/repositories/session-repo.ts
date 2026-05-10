/**
 * AUTONOMOUS MODE — Session Repository
 *
 * CRUD operations for the sessions table.
 * Handles session lifecycle: create, update, find unfinished, archive.
 */

import Database from 'better-sqlite3';

export interface SessionRow {
  session_id: string;
  created_at: string;
  updated_at: string;
  status: 'ACTIVE' | 'PAUSED' | 'COMPLETE' | 'INCOMPLETE';
  raw_objective: string;
  config_snapshot: string;
  convergence_state: 'CONVERGING' | 'STABLE' | 'DIVERGING' | 'COMPLETE';
  final_report: string | null;
  total_tokens_used: number;
  estimated_cost_usd: number;
}

export class SessionRepository {
  constructor(private db: Database.Database) {}

  create(params: {
    sessionId: string;
    rawObjective: string;
    configSnapshot: string;
  }): SessionRow {
    const now = new Date().toISOString();
    const row: SessionRow = {
      session_id: params.sessionId,
      created_at: now,
      updated_at: now,
      status: 'ACTIVE',
      raw_objective: params.rawObjective,
      config_snapshot: params.configSnapshot,
      convergence_state: 'CONVERGING',
      final_report: null,
      total_tokens_used: 0,
      estimated_cost_usd: 0.0,
    };

    this.db.prepare(`
      INSERT INTO sessions (
        session_id, created_at, updated_at, status,
        raw_objective, config_snapshot, convergence_state,
        final_report, total_tokens_used, estimated_cost_usd
      ) VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?)
    `).run(
      row.session_id, row.created_at, row.updated_at, row.status,
      row.raw_objective, row.config_snapshot, row.convergence_state,
      row.final_report, row.total_tokens_used, row.estimated_cost_usd
    );

    return row;
  }

  get(sessionId: string): SessionRow | undefined {
    return this.db.prepare(
      `SELECT * FROM sessions WHERE session_id = ?`
    ).get(sessionId) as SessionRow | undefined;
  }

  updateStatus(sessionId: string, status: SessionRow['status']): void {
    this.db.prepare(`
      UPDATE sessions SET status = ?, updated_at = ? WHERE session_id = ?
    `).run(status, new Date().toISOString(), sessionId);
  }

  updateConvergenceState(sessionId: string, state: SessionRow['convergence_state']): void {
    this.db.prepare(`
      UPDATE sessions SET convergence_state = ?, updated_at = ? WHERE session_id = ?
    `).run(state, new Date().toISOString(), sessionId);
  }

  updateTokenUsage(sessionId: string, tokensUsed: number, costUsd: number): void {
    this.db.prepare(`
      UPDATE sessions
      SET total_tokens_used = total_tokens_used + ?,
          estimated_cost_usd = estimated_cost_usd + ?,
          updated_at = ?
      WHERE session_id = ?
    `).run(tokensUsed, costUsd, new Date().toISOString(), sessionId);
  }

  setFinalReport(sessionId: string, report: string): void {
    this.db.prepare(`
      UPDATE sessions SET final_report = ?, updated_at = ? WHERE session_id = ?
    `).run(report, new Date().toISOString(), sessionId);
  }

  /**
   * Find sessions that were interrupted (ACTIVE or PAUSED).
   * Used for crash recovery on session start.
   */
  findUnfinished(): SessionRow[] {
    // Note: this queries across ALL session databases.
    // In practice, we scan the sessions directory and open each db to check.
    return this.db.prepare(
      `SELECT * FROM sessions WHERE status IN ('ACTIVE', 'PAUSED') ORDER BY created_at DESC`
    ).all() as SessionRow[];
  }
}
