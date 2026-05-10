/**
 * AUTONOMOUS MODE — Database Connection Factory
 *
 * Creates and manages SQLite database connections using better-sqlite3.
 * One database file per session. WAL mode, foreign keys enabled.
 */

import Database from 'better-sqlite3';
import * as path from 'path';
import * as fs from 'fs';
import * as crypto from 'crypto';
import { PATHS } from '../config/loader';
import { CREATE_SCHEMA_SQL, SCHEMA_VERSION } from './schema';

/**
 * Generate a session ID in the format: autonomous_{YYYYMMDD}_{HHMMSS}_{6-char-random}
 */
export function generateSessionId(): string {
  const now = new Date();
  const date = now.toISOString().slice(0, 10).replace(/-/g, '');
  const time = now.toISOString().slice(11, 19).replace(/:/g, '');
  const rand = crypto.randomBytes(3).toString('hex');
  return `autonomous_${date}_${time}_${rand}`;
}

/**
 * Get the database file path for a session.
 */
export function getSessionDbPath(sessionId: string): string {
  return path.join(PATHS.sessionsDir, `${sessionId}.db`);
}

/**
 * Open or create a session database with full schema.
 */
export function openSessionDb(sessionId: string): Database.Database {
  fs.mkdirSync(PATHS.sessionsDir, { recursive: true });

  const dbPath = getSessionDbPath(sessionId);
  const db = new Database(dbPath);

  // Enable WAL mode for concurrent reads
  db.pragma('journal_mode = WAL');

  // Enable foreign key enforcement
  db.pragma('foreign_keys = ON');

  // Serialized writes for deadlock prevention
  db.pragma('busy_timeout = 5000');

  // Initialize schema if needed
  initializeSchema(db);

  return db;
}

/**
 * Initialize the database schema if it hasn't been created yet.
 */
function initializeSchema(db: Database.Database): void {
  const versionRow = db.prepare(
    `SELECT name FROM sqlite_master WHERE type='table' AND name='schema_version'`
  ).get() as { name: string } | undefined;

  if (!versionRow) {
    // Fresh database — create all tables
    db.exec(CREATE_SCHEMA_SQL);

    // Record schema version
    db.prepare(
      `INSERT INTO schema_version (version, applied_at) VALUES (?, ?)`
    ).run(SCHEMA_VERSION, new Date().toISOString());

    return;
  }

  // Check current version and run migrations if needed
  const currentVersion = db.prepare(
    `SELECT MAX(version) as version FROM schema_version`
  ).get() as { version: number } | undefined;

  if (currentVersion && currentVersion.version < SCHEMA_VERSION) {
    runMigrations(db, currentVersion.version, SCHEMA_VERSION);
  }
}

/**
 * Run schema migrations from fromVersion to toVersion.
 * Migrations are append-only — never drop columns or tables.
 */
function runMigrations(
  db: Database.Database,
  fromVersion: number,
  toVersion: number
): void {
  // Migration scripts will be added here as the schema evolves.
  // Each migration is a function that takes the db and applies changes.
  const migrations: Record<number, (db: Database.Database) => void> = {
    // Example: version 2 migration
    // 2: (db) => { db.exec('ALTER TABLE sessions ADD COLUMN new_field TEXT'); }
  };

  for (let v = fromVersion + 1; v <= toVersion; v++) {
    const migration = migrations[v];
    if (migration) {
      db.transaction(() => {
        migration(db);
        db.prepare(
          `INSERT INTO schema_version (version, applied_at) VALUES (?, ?)`
        ).run(v, new Date().toISOString());
      })();
    }
  }
}

/**
 * List all session database files, returning session metadata.
 */
export function listSessionDatabases(): Array<{
  sessionId: string;
  path: string;
  sizeBytes: number;
  modifiedAt: Date;
}> {
  if (!fs.existsSync(PATHS.sessionsDir)) {
    return [];
  }

  return fs
    .readdirSync(PATHS.sessionsDir)
    .filter((f) => f.endsWith('.db') && f.startsWith('autonomous_'))
    .map((f) => {
      const fullPath = path.join(PATHS.sessionsDir, f);
      const stat = fs.statSync(fullPath);
      return {
        sessionId: f.replace('.db', ''),
        path: fullPath,
        sizeBytes: stat.size,
        modifiedAt: stat.mtime,
      };
    })
    .sort((a, b) => b.modifiedAt.getTime() - a.modifiedAt.getTime());
}

/**
 * Archive a session database to the archived directory.
 */
export function archiveSessionDb(sessionId: string): void {
  const sourcePath = getSessionDbPath(sessionId);
  const destPath = path.join(PATHS.archivedDir, `${sessionId}.db`);

  fs.mkdirSync(PATHS.archivedDir, { recursive: true });

  if (fs.existsSync(sourcePath)) {
    fs.renameSync(sourcePath, destPath);

    // Also move WAL and SHM files if they exist
    for (const ext of ['-wal', '-shm']) {
      const walSource = sourcePath + ext;
      if (fs.existsSync(walSource)) {
        fs.renameSync(walSource, destPath + ext);
      }
    }
  }
}
