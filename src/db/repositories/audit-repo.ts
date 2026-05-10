/**
 * AUTONOMOUS MODE — Audit Log Repository
 *
 * Append-only audit log with SHA-256 integrity hash chaining.
 * Also writes NDJSON to a file for external consumption.
 */

import Database from 'better-sqlite3';
import * as crypto from 'crypto';
import * as fs from 'fs';
import * as path from 'path';
import { PATHS } from '../../config/loader';

// ──────────────────────────────────────────
// Types
// ──────────────────────────────────────────

export type AuditEventType =
  | 'SESSION_START' | 'SESSION_END' | 'SESSION_PAUSE' | 'SESSION_RESUME'
  | 'TASK_CREATED' | 'TASK_STATE_TRANSITION' | 'TASK_REOPENED'
  | 'SUB_AGENT_SPAWNED' | 'SUB_AGENT_COMPLETED' | 'SUB_AGENT_FAILED'
  | 'PROMPT_INJECTED' | 'RESPONSE_PARSED'
  | 'TOOL_CALL_RECORDED' | 'TOOL_RESULT_RECORDED'
  | 'VALIDATION_RUN' | 'VERIFICATION_RUN' | 'EVIDENCE_RECORDED'
  | 'RECOVERY_INITIATED' | 'CONVERGENCE_EVALUATED'
  | 'HUMAN_ESCALATION' | 'HUMAN_RESPONSE_RECEIVED'
  | 'INTEGRITY_VIOLATION' | 'RATE_LIMIT_BACKOFF';

export interface AuditLogRow {
  log_id: string;
  session_id: string;
  logged_at: string;
  event_type: AuditEventType;
  task_id: string | null;
  agent_role: string | null;
  hook_name: string | null;
  summary: string;
  payload: string | null;
  integrity_hash: string;
}

// ──────────────────────────────────────────
// Repository
// ──────────────────────────────────────────

export class AuditRepository {
  private lastHash: string = '0000000000000000000000000000000000000000000000000000000000000000';
  private ndjsonPath: string;
  private ndjsonStream: fs.WriteStream | null = null;

  constructor(
    private db: Database.Database,
    private sessionId: string
  ) {
    this.ndjsonPath = path.join(PATHS.auditDir, `${sessionId}.ndjson`);

    // Load the last hash from the database for chain continuity
    const lastRow = db.prepare(
      `SELECT integrity_hash FROM audit_log WHERE session_id = ? ORDER BY logged_at DESC LIMIT 1`
    ).get(sessionId) as { integrity_hash: string } | undefined;

    if (lastRow) {
      this.lastHash = lastRow.integrity_hash;
    }

    // Open NDJSON file for append
    fs.mkdirSync(PATHS.auditDir, { recursive: true });
    this.ndjsonStream = fs.createWriteStream(this.ndjsonPath, { flags: 'a' });
  }

  /**
   * Compute integrity hash: SHA-256(previousHash + eventType + timestamp + summary)
   */
  private computeIntegrityHash(
    eventType: string,
    timestamp: string,
    summary: string
  ): string {
    const input = `${this.lastHash}|${eventType}|${timestamp}|${summary}`;
    return crypto.createHash('sha256').update(input).digest('hex');
  }

  /**
   * Append an audit event. Immutable — cannot be modified or deleted.
   */
  log(params: {
    eventType: AuditEventType;
    taskId?: string;
    agentRole?: string;
    hookName?: string;
    summary: string;
    payload?: Record<string, unknown>;
  }): AuditLogRow {
    const logId = crypto.randomUUID();
    const now = new Date().toISOString();
    const integrityHash = this.computeIntegrityHash(
      params.eventType,
      now,
      params.summary
    );

    const row: AuditLogRow = {
      log_id: logId,
      session_id: this.sessionId,
      logged_at: now,
      event_type: params.eventType,
      task_id: params.taskId ?? null,
      agent_role: params.agentRole ?? null,
      hook_name: params.hookName ?? null,
      summary: params.summary,
      payload: params.payload ? JSON.stringify(params.payload) : null,
      integrity_hash: integrityHash,
    };

    this.db.prepare(`
      INSERT INTO audit_log (
        log_id, session_id, logged_at, event_type,
        task_id, agent_role, hook_name, summary,
        payload, integrity_hash
      ) VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?)
    `).run(
      row.log_id, row.session_id, row.logged_at, row.event_type,
      row.task_id, row.agent_role, row.hook_name, row.summary,
      row.payload, row.integrity_hash
    );

    // Update chain
    this.lastHash = integrityHash;

    // Write to NDJSON file
    if (this.ndjsonStream) {
      this.ndjsonStream.write(JSON.stringify(row) + '\n');
    }

    return row;
  }

  /**
   * Verify the integrity of the entire audit log chain.
   * Returns true if all hashes are valid.
   */
  verifyIntegrity(): { valid: boolean; brokenAt?: string } {
    const rows = this.db.prepare(
      `SELECT * FROM audit_log WHERE session_id = ? ORDER BY logged_at`
    ).all(this.sessionId) as AuditLogRow[];

    let previousHash = '0000000000000000000000000000000000000000000000000000000000000000';

    for (const row of rows) {
      const expectedHash = crypto
        .createHash('sha256')
        .update(`${previousHash}|${row.event_type}|${row.logged_at}|${row.summary}`)
        .digest('hex');

      if (row.integrity_hash !== expectedHash) {
        return { valid: false, brokenAt: row.log_id };
      }

      previousHash = row.integrity_hash;
    }

    return { valid: true };
  }

  /**
   * Get all audit events for a session.
   */
  getAll(): AuditLogRow[] {
    return this.db.prepare(
      `SELECT * FROM audit_log WHERE session_id = ? ORDER BY logged_at`
    ).all(this.sessionId) as AuditLogRow[];
  }

  /**
   * Get audit events for a specific task.
   */
  getByTask(taskId: string): AuditLogRow[] {
    return this.db.prepare(
      `SELECT * FROM audit_log WHERE session_id = ? AND task_id = ? ORDER BY logged_at`
    ).all(this.sessionId, taskId) as AuditLogRow[];
  }

  /**
   * Get audit events of a specific type.
   */
  getByType(eventType: AuditEventType): AuditLogRow[] {
    return this.db.prepare(
      `SELECT * FROM audit_log WHERE session_id = ? AND event_type = ? ORDER BY logged_at`
    ).all(this.sessionId, eventType) as AuditLogRow[];
  }

  /**
   * Close the NDJSON write stream.
   */
  close(): void {
    if (this.ndjsonStream) {
      this.ndjsonStream.end();
      this.ndjsonStream = null;
    }
  }
}
