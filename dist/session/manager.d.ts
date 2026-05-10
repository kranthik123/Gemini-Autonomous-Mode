/**
 * AUTONOMOUS MODE — Session Manager
 *
 * Session lifecycle: create, resume, pause, terminate.
 * Crash recovery: detect unfinished sessions, reset interrupted states.
 */
import Database from 'better-sqlite3';
import { SessionRow } from '../db/repositories/session-repo';
export interface SessionInfo {
    sessionId: string;
    status: string;
    createdAt: string;
    taskCount: number;
    convergenceState: string;
}
export declare class SessionManager {
    /**
     * Create a new session.
     */
    createSession(objective: string): {
        sessionId: string;
        db: Database.Database;
    };
    /**
     * Resume an existing session.
     */
    resumeSession(sessionId: string): {
        db: Database.Database;
        session: SessionRow;
    };
    /**
     * Find all unfinished sessions that can be resumed.
     */
    findResumableSessions(): SessionInfo[];
    /**
     * Pause a session (save state for later resume).
     */
    pauseSession(db: Database.Database, sessionId: string): void;
    /**
     * Archive completed sessions older than the configured threshold.
     */
    archiveOldSessions(days: number): number;
    /**
     * Reset tasks that were in transient states when the session was interrupted.
     * EXECUTING → READY (will be re-executed)
     * VALIDATING → EXECUTING (will re-validate after re-execution finishes)
     * VERIFYING → VALIDATING (will re-verify)
     * REPAIRING → FAILED (will re-enter recovery)
     */
    private resetInterruptedTasks;
}
//# sourceMappingURL=manager.d.ts.map