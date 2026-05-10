/**
 * AUTONOMOUS MODE — Audit Log Repository
 *
 * Append-only audit log with SHA-256 integrity hash chaining.
 * Also writes NDJSON to a file for external consumption.
 */
import Database from 'better-sqlite3';
export type AuditEventType = 'SESSION_START' | 'SESSION_END' | 'SESSION_PAUSE' | 'SESSION_RESUME' | 'TASK_CREATED' | 'TASK_STATE_TRANSITION' | 'TASK_REOPENED' | 'SUB_AGENT_SPAWNED' | 'SUB_AGENT_COMPLETED' | 'SUB_AGENT_FAILED' | 'PROMPT_INJECTED' | 'RESPONSE_PARSED' | 'TOOL_CALL_RECORDED' | 'TOOL_RESULT_RECORDED' | 'VALIDATION_RUN' | 'VERIFICATION_RUN' | 'EVIDENCE_RECORDED' | 'RECOVERY_INITIATED' | 'CONVERGENCE_EVALUATED' | 'HUMAN_ESCALATION' | 'HUMAN_RESPONSE_RECEIVED' | 'INTEGRITY_VIOLATION' | 'RATE_LIMIT_BACKOFF';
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
export declare class AuditRepository {
    private db;
    private sessionId;
    private lastHash;
    private ndjsonPath;
    private ndjsonStream;
    constructor(db: Database.Database, sessionId: string);
    /**
     * Compute integrity hash: SHA-256(previousHash + eventType + timestamp + summary)
     */
    private computeIntegrityHash;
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
    }): AuditLogRow;
    /**
     * Verify the integrity of the entire audit log chain.
     * Returns true if all hashes are valid.
     */
    verifyIntegrity(): {
        valid: boolean;
        brokenAt?: string;
    };
    /**
     * Get all audit events for a session.
     */
    getAll(): AuditLogRow[];
    /**
     * Get audit events for a specific task.
     */
    getByTask(taskId: string): AuditLogRow[];
    /**
     * Get audit events of a specific type.
     */
    getByType(eventType: AuditEventType): AuditLogRow[];
    /**
     * Close the NDJSON write stream.
     */
    close(): void;
}
//# sourceMappingURL=audit-repo.d.ts.map