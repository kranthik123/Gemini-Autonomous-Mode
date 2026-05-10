/**
 * AUTONOMOUS MODE — Database Connection Factory
 *
 * Creates and manages SQLite database connections using better-sqlite3.
 * One database file per session. WAL mode, foreign keys enabled.
 */
import Database from 'better-sqlite3';
/**
 * Generate a session ID in the format: autonomous_{YYYYMMDD}_{HHMMSS}_{6-char-random}
 */
export declare function generateSessionId(): string;
/**
 * Get the database file path for a session.
 */
export declare function getSessionDbPath(sessionId: string): string;
/**
 * Open or create a session database with full schema.
 */
export declare function openSessionDb(sessionId: string): Database.Database;
/**
 * List all session database files, returning session metadata.
 */
export declare function listSessionDatabases(): Array<{
    sessionId: string;
    path: string;
    sizeBytes: number;
    modifiedAt: Date;
}>;
/**
 * Archive a session database to the archived directory.
 */
export declare function archiveSessionDb(sessionId: string): void;
//# sourceMappingURL=connection.d.ts.map