/**
 * AUTONOMOUS MODE — Evidence Repository
 *
 * CRUD for evidence_records table.
 * Enforces anti-fabrication constraint.
 */
import Database from 'better-sqlite3';
export type EvidenceType = 'SHELL_EXIT_CODE' | 'SHELL_STDOUT' | 'SHELL_STDERR' | 'FILE_WRITE_CONFIRM' | 'FILE_READ_CONTENT' | 'TEST_RESULT' | 'STATIC_ANALYSIS' | 'BUILD_RESULT' | 'RUNTIME_LOG' | 'VERIFIER_VERDICT' | 'VALIDATOR_VERDICT' | 'RECOVERY_PLAN' | 'HUMAN_CONFIRMATION' | 'CONVERGENCE_SNAPSHOT';
export type SourceAgent = 'PLANNER' | 'EXECUTOR' | 'VALIDATOR' | 'VERIFIER' | 'RECOVERY_AGENT' | 'CONVERGENCE_MONITOR' | 'ORCHESTRATOR' | 'HUMAN';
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
export declare class EvidenceRepository {
    private db;
    constructor(db: Database.Database);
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
    }): EvidenceRow;
    get(evidenceId: string): EvidenceRow | undefined;
    getByTask(taskId: string): EvidenceRow[];
    getBySession(sessionId: string): EvidenceRow[];
    getByType(taskId: string, evidenceType: EvidenceType): EvidenceRow[];
    getByAgent(taskId: string, sourceAgent: SourceAgent): EvidenceRow[];
    /**
     * Get evidence that supports a PASS verdict for a task.
     */
    getPassingEvidence(taskId: string): EvidenceRow[];
    /**
     * Get evidence that indicates FAIL for a task.
     */
    getFailingEvidence(taskId: string): EvidenceRow[];
    /**
     * Count evidence records by result type for a task.
     */
    countByResult(taskId: string): Record<ParsedResult, number>;
}
//# sourceMappingURL=evidence-repo.d.ts.map