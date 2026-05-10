"use strict";
/**
 * AUTONOMOUS MODE — Database Connection Factory
 *
 * Creates and manages SQLite database connections using better-sqlite3.
 * One database file per session. WAL mode, foreign keys enabled.
 */
var __createBinding = (this && this.__createBinding) || (Object.create ? (function(o, m, k, k2) {
    if (k2 === undefined) k2 = k;
    var desc = Object.getOwnPropertyDescriptor(m, k);
    if (!desc || ("get" in desc ? !m.__esModule : desc.writable || desc.configurable)) {
      desc = { enumerable: true, get: function() { return m[k]; } };
    }
    Object.defineProperty(o, k2, desc);
}) : (function(o, m, k, k2) {
    if (k2 === undefined) k2 = k;
    o[k2] = m[k];
}));
var __setModuleDefault = (this && this.__setModuleDefault) || (Object.create ? (function(o, v) {
    Object.defineProperty(o, "default", { enumerable: true, value: v });
}) : function(o, v) {
    o["default"] = v;
});
var __importStar = (this && this.__importStar) || (function () {
    var ownKeys = function(o) {
        ownKeys = Object.getOwnPropertyNames || function (o) {
            var ar = [];
            for (var k in o) if (Object.prototype.hasOwnProperty.call(o, k)) ar[ar.length] = k;
            return ar;
        };
        return ownKeys(o);
    };
    return function (mod) {
        if (mod && mod.__esModule) return mod;
        var result = {};
        if (mod != null) for (var k = ownKeys(mod), i = 0; i < k.length; i++) if (k[i] !== "default") __createBinding(result, mod, k[i]);
        __setModuleDefault(result, mod);
        return result;
    };
})();
var __importDefault = (this && this.__importDefault) || function (mod) {
    return (mod && mod.__esModule) ? mod : { "default": mod };
};
Object.defineProperty(exports, "__esModule", { value: true });
exports.generateSessionId = generateSessionId;
exports.getSessionDbPath = getSessionDbPath;
exports.openSessionDb = openSessionDb;
exports.listSessionDatabases = listSessionDatabases;
exports.archiveSessionDb = archiveSessionDb;
const better_sqlite3_1 = __importDefault(require("better-sqlite3"));
const path = __importStar(require("path"));
const fs = __importStar(require("fs"));
const crypto = __importStar(require("crypto"));
const loader_1 = require("../config/loader");
const schema_1 = require("./schema");
/**
 * Generate a session ID in the format: autonomous_{YYYYMMDD}_{HHMMSS}_{6-char-random}
 */
function generateSessionId() {
    const now = new Date();
    const date = now.toISOString().slice(0, 10).replace(/-/g, '');
    const time = now.toISOString().slice(11, 19).replace(/:/g, '');
    const rand = crypto.randomBytes(3).toString('hex');
    return `autonomous_${date}_${time}_${rand}`;
}
/**
 * Get the database file path for a session.
 */
function getSessionDbPath(sessionId) {
    return path.join(loader_1.PATHS.sessionsDir, `${sessionId}.db`);
}
/**
 * Open or create a session database with full schema.
 */
function openSessionDb(sessionId) {
    fs.mkdirSync(loader_1.PATHS.sessionsDir, { recursive: true });
    const dbPath = getSessionDbPath(sessionId);
    const db = new better_sqlite3_1.default(dbPath);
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
function initializeSchema(db) {
    const versionRow = db.prepare(`SELECT name FROM sqlite_master WHERE type='table' AND name='schema_version'`).get();
    if (!versionRow) {
        // Fresh database — create all tables
        db.exec(schema_1.CREATE_SCHEMA_SQL);
        // Record schema version
        db.prepare(`INSERT INTO schema_version (version, applied_at) VALUES (?, ?)`).run(schema_1.SCHEMA_VERSION, new Date().toISOString());
        return;
    }
    // Check current version and run migrations if needed
    const currentVersion = db.prepare(`SELECT MAX(version) as version FROM schema_version`).get();
    if (currentVersion && currentVersion.version < schema_1.SCHEMA_VERSION) {
        runMigrations(db, currentVersion.version, schema_1.SCHEMA_VERSION);
    }
}
/**
 * Run schema migrations from fromVersion to toVersion.
 * Migrations are append-only — never drop columns or tables.
 */
function runMigrations(db, fromVersion, toVersion) {
    // Migration scripts will be added here as the schema evolves.
    // Each migration is a function that takes the db and applies changes.
    const migrations = {
    // Example: version 2 migration
    // 2: (db) => { db.exec('ALTER TABLE sessions ADD COLUMN new_field TEXT'); }
    };
    for (let v = fromVersion + 1; v <= toVersion; v++) {
        const migration = migrations[v];
        if (migration) {
            db.transaction(() => {
                migration(db);
                db.prepare(`INSERT INTO schema_version (version, applied_at) VALUES (?, ?)`).run(v, new Date().toISOString());
            })();
        }
    }
}
/**
 * List all session database files, returning session metadata.
 */
function listSessionDatabases() {
    if (!fs.existsSync(loader_1.PATHS.sessionsDir)) {
        return [];
    }
    return fs
        .readdirSync(loader_1.PATHS.sessionsDir)
        .filter((f) => f.endsWith('.db') && f.startsWith('autonomous_'))
        .map((f) => {
        const fullPath = path.join(loader_1.PATHS.sessionsDir, f);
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
function archiveSessionDb(sessionId) {
    const sourcePath = getSessionDbPath(sessionId);
    const destPath = path.join(loader_1.PATHS.archivedDir, `${sessionId}.db`);
    fs.mkdirSync(loader_1.PATHS.archivedDir, { recursive: true });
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
//# sourceMappingURL=connection.js.map