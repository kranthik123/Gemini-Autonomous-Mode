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
export declare class SessionRepository {
    private db;
    constructor(db: Database.Database);
    create(params: {
        sessionId: string;
        rawObjective: string;
        configSnapshot: string;
    }): SessionRow;
    get(sessionId: string): SessionRow | undefined;
    updateStatus(sessionId: string, status: SessionRow['status']): void;
    updateConvergenceState(sessionId: string, state: SessionRow['convergence_state']): void;
    updateTokenUsage(sessionId: string, tokensUsed: number, costUsd: number): void;
    setFinalReport(sessionId: string, report: string): void;
    /**
     * Find sessions that were interrupted (ACTIVE or PAUSED).
     * Used for crash recovery on session start.
     */
    findUnfinished(): SessionRow[];
}
//# sourceMappingURL=session-repo.d.ts.map