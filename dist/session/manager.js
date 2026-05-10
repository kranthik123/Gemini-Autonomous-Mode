"use strict";
/**
 * AUTONOMOUS MODE — Session Manager
 *
 * Session lifecycle: create, resume, pause, terminate.
 * Crash recovery: detect unfinished sessions, reset interrupted states.
 */
Object.defineProperty(exports, "__esModule", { value: true });
exports.SessionManager = void 0;
const connection_1 = require("../db/connection");
const session_repo_1 = require("../db/repositories/session-repo");
const task_repo_1 = require("../db/repositories/task-repo");
const loader_1 = require("../config/loader");
class SessionManager {
    /**
     * Create a new session.
     */
    createSession(objective) {
        const config = (0, loader_1.loadConfig)();
        const sessionId = (0, connection_1.generateSessionId)();
        const db = (0, connection_1.openSessionDb)(sessionId);
        const repo = new session_repo_1.SessionRepository(db);
        repo.create({
            sessionId,
            rawObjective: objective,
            configSnapshot: JSON.stringify(config),
        });
        return { sessionId, db };
    }
    /**
     * Resume an existing session.
     */
    resumeSession(sessionId) {
        const db = (0, connection_1.openSessionDb)(sessionId);
        const repo = new session_repo_1.SessionRepository(db);
        const session = repo.get(sessionId);
        if (!session)
            throw new Error(`Session ${sessionId} not found`);
        // Reset session status to ACTIVE
        repo.updateStatus(sessionId, 'ACTIVE');
        // Reset any tasks in transient states (EXECUTING, VALIDATING, VERIFYING)
        // back to their safe prior states
        const taskRepo = new task_repo_1.TaskRepository(db);
        this.resetInterruptedTasks(taskRepo, sessionId);
        return { db, session };
    }
    /**
     * Find all unfinished sessions that can be resumed.
     */
    findResumableSessions() {
        const sessions = [];
        const dbFiles = (0, connection_1.listSessionDatabases)();
        for (const dbFile of dbFiles) {
            try {
                const db = (0, connection_1.openSessionDb)(dbFile.sessionId);
                const repo = new session_repo_1.SessionRepository(db);
                const session = repo.get(dbFile.sessionId);
                if (session && (session.status === 'ACTIVE' || session.status === 'PAUSED')) {
                    const taskRepo = new task_repo_1.TaskRepository(db);
                    const tasks = taskRepo.getTasksBySession(dbFile.sessionId);
                    sessions.push({
                        sessionId: dbFile.sessionId,
                        status: session.status,
                        createdAt: session.created_at,
                        taskCount: tasks.length,
                        convergenceState: session.convergence_state,
                    });
                }
                db.close();
            }
            catch {
                // Skip corrupted databases
            }
        }
        return sessions;
    }
    /**
     * Pause a session (save state for later resume).
     */
    pauseSession(db, sessionId) {
        const repo = new session_repo_1.SessionRepository(db);
        repo.updateStatus(sessionId, 'PAUSED');
    }
    /**
     * Archive completed sessions older than the configured threshold.
     */
    archiveOldSessions(days) {
        const cutoff = new Date();
        cutoff.setDate(cutoff.getDate() - days);
        let archived = 0;
        const dbFiles = (0, connection_1.listSessionDatabases)();
        for (const dbFile of dbFiles) {
            if (dbFile.modifiedAt < cutoff) {
                try {
                    const db = (0, connection_1.openSessionDb)(dbFile.sessionId);
                    const repo = new session_repo_1.SessionRepository(db);
                    const session = repo.get(dbFile.sessionId);
                    db.close();
                    if (session && session.status === 'COMPLETE') {
                        (0, connection_1.archiveSessionDb)(dbFile.sessionId);
                        archived++;
                    }
                }
                catch {
                    // Skip corrupted databases
                }
            }
        }
        return archived;
    }
    /**
     * Reset tasks that were in transient states when the session was interrupted.
     * EXECUTING → READY (will be re-executed)
     * VALIDATING → EXECUTING (will re-validate after re-execution finishes)
     * VERIFYING → VALIDATING (will re-verify)
     * REPAIRING → FAILED (will re-enter recovery)
     */
    resetInterruptedTasks(taskRepo, sessionId) {
        const transientResets = [
            ['EXECUTING', 'READY', 'Reset from interrupted EXECUTING'],
            ['VALIDATING', 'READY', 'Reset from interrupted VALIDATING'],
            ['VERIFYING', 'READY', 'Reset from interrupted VERIFYING'],
        ];
        for (const [fromState, toState, reason] of transientResets) {
            const tasks = taskRepo.getTasksByState(sessionId, fromState);
            for (const task of tasks) {
                try {
                    // Direct update (bypasses transition validation for crash recovery)
                    taskRepo['db'].prepare(`UPDATE task_nodes SET execution_state = ?, updated_at = ? WHERE task_id = ?`).run(toState, new Date().toISOString(), task.task_id);
                }
                catch {
                    // Best effort
                }
            }
        }
    }
}
exports.SessionManager = SessionManager;
//# sourceMappingURL=manager.js.map