/**
 * AUTONOMOUS MODE — Session Manager
 *
 * Session lifecycle: create, resume, pause, terminate.
 * Crash recovery: detect unfinished sessions, reset interrupted states.
 */

import Database from 'better-sqlite3';
import { openSessionDb, generateSessionId, listSessionDatabases, archiveSessionDb } from '../db/connection';
import { SessionRepository, SessionRow } from '../db/repositories/session-repo';
import { TaskRepository, ExecutionState } from '../db/repositories/task-repo';
import { loadConfig, PATHS } from '../config/loader';

export interface SessionInfo {
  sessionId: string;
  status: string;
  createdAt: string;
  taskCount: number;
  convergenceState: string;
}

export class SessionManager {

  /**
   * Create a new session.
   */
  createSession(objective: string): { sessionId: string; db: Database.Database } {
    const config = loadConfig();
    const sessionId = generateSessionId();
    const db = openSessionDb(sessionId);
    const repo = new SessionRepository(db);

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
  resumeSession(sessionId: string): { db: Database.Database; session: SessionRow } {
    const db = openSessionDb(sessionId);
    const repo = new SessionRepository(db);
    const session = repo.get(sessionId);

    if (!session) throw new Error(`Session ${sessionId} not found`);

    // Reset session status to ACTIVE
    repo.updateStatus(sessionId, 'ACTIVE');

    // Reset any tasks in transient states (EXECUTING, VALIDATING, VERIFYING)
    // back to their safe prior states
    const taskRepo = new TaskRepository(db);
    this.resetInterruptedTasks(taskRepo, sessionId);

    return { db, session };
  }

  /**
   * Find all unfinished sessions that can be resumed.
   */
  findResumableSessions(): SessionInfo[] {
    const sessions: SessionInfo[] = [];
    const dbFiles = listSessionDatabases();

    for (const dbFile of dbFiles) {
      try {
        const db = openSessionDb(dbFile.sessionId);
        const repo = new SessionRepository(db);
        const session = repo.get(dbFile.sessionId);

        if (session && (session.status === 'ACTIVE' || session.status === 'PAUSED')) {
          const taskRepo = new TaskRepository(db);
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
      } catch {
        // Skip corrupted databases
      }
    }

    return sessions;
  }

  /**
   * Pause a session (save state for later resume).
   */
  pauseSession(db: Database.Database, sessionId: string): void {
    const repo = new SessionRepository(db);
    repo.updateStatus(sessionId, 'PAUSED');
  }

  /**
   * Archive completed sessions older than the configured threshold.
   */
  archiveOldSessions(days: number): number {
    const cutoff = new Date();
    cutoff.setDate(cutoff.getDate() - days);
    let archived = 0;

    const dbFiles = listSessionDatabases();
    for (const dbFile of dbFiles) {
      if (dbFile.modifiedAt < cutoff) {
        try {
          const db = openSessionDb(dbFile.sessionId);
          const repo = new SessionRepository(db);
          const session = repo.get(dbFile.sessionId);
          db.close();

          if (session && session.status === 'COMPLETE') {
            archiveSessionDb(dbFile.sessionId);
            archived++;
          }
        } catch {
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
  private resetInterruptedTasks(taskRepo: TaskRepository, sessionId: string): void {
    const transientResets: Array<[ExecutionState, ExecutionState, string]> = [
      ['EXECUTING' as ExecutionState, 'READY' as ExecutionState, 'Reset from interrupted EXECUTING'],
      ['VALIDATING' as ExecutionState, 'READY' as ExecutionState, 'Reset from interrupted VALIDATING'],
      ['VERIFYING' as ExecutionState, 'READY' as ExecutionState, 'Reset from interrupted VERIFYING'],
    ];

    for (const [fromState, toState, reason] of transientResets) {
      const tasks = taskRepo.getTasksByState(sessionId, fromState);
      for (const task of tasks) {
        try {
          // Direct update (bypasses transition validation for crash recovery)
          taskRepo['db'].prepare(
            `UPDATE task_nodes SET execution_state = ?, updated_at = ? WHERE task_id = ?`
          ).run(toState, new Date().toISOString(), task.task_id);
        } catch {
          // Best effort
        }
      }
    }
  }
}
