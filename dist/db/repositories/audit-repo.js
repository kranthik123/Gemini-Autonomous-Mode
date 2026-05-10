"use strict";
/**
 * AUTONOMOUS MODE — Audit Log Repository
 *
 * Append-only audit log with SHA-256 integrity hash chaining.
 * Also writes NDJSON to a file for external consumption.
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
Object.defineProperty(exports, "__esModule", { value: true });
exports.AuditRepository = void 0;
const crypto = __importStar(require("crypto"));
const fs = __importStar(require("fs"));
const path = __importStar(require("path"));
const loader_1 = require("../../config/loader");
// ──────────────────────────────────────────
// Repository
// ──────────────────────────────────────────
class AuditRepository {
    db;
    sessionId;
    lastHash = '0000000000000000000000000000000000000000000000000000000000000000';
    ndjsonPath;
    ndjsonStream = null;
    constructor(db, sessionId) {
        this.db = db;
        this.sessionId = sessionId;
        this.ndjsonPath = path.join(loader_1.PATHS.auditDir, `${sessionId}.ndjson`);
        // Load the last hash from the database for chain continuity
        const lastRow = db.prepare(`SELECT integrity_hash FROM audit_log WHERE session_id = ? ORDER BY logged_at DESC LIMIT 1`).get(sessionId);
        if (lastRow) {
            this.lastHash = lastRow.integrity_hash;
        }
        // Open NDJSON file for append
        fs.mkdirSync(loader_1.PATHS.auditDir, { recursive: true });
        this.ndjsonStream = fs.createWriteStream(this.ndjsonPath, { flags: 'a' });
    }
    /**
     * Compute integrity hash: SHA-256(previousHash + eventType + timestamp + summary)
     */
    computeIntegrityHash(eventType, timestamp, summary) {
        const input = `${this.lastHash}|${eventType}|${timestamp}|${summary}`;
        return crypto.createHash('sha256').update(input).digest('hex');
    }
    /**
     * Append an audit event. Immutable — cannot be modified or deleted.
     */
    log(params) {
        const logId = crypto.randomUUID();
        const now = new Date().toISOString();
        const integrityHash = this.computeIntegrityHash(params.eventType, now, params.summary);
        const row = {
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
    `).run(row.log_id, row.session_id, row.logged_at, row.event_type, row.task_id, row.agent_role, row.hook_name, row.summary, row.payload, row.integrity_hash);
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
    verifyIntegrity() {
        const rows = this.db.prepare(`SELECT * FROM audit_log WHERE session_id = ? ORDER BY logged_at`).all(this.sessionId);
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
    getAll() {
        return this.db.prepare(`SELECT * FROM audit_log WHERE session_id = ? ORDER BY logged_at`).all(this.sessionId);
    }
    /**
     * Get audit events for a specific task.
     */
    getByTask(taskId) {
        return this.db.prepare(`SELECT * FROM audit_log WHERE session_id = ? AND task_id = ? ORDER BY logged_at`).all(this.sessionId, taskId);
    }
    /**
     * Get audit events of a specific type.
     */
    getByType(eventType) {
        return this.db.prepare(`SELECT * FROM audit_log WHERE session_id = ? AND event_type = ? ORDER BY logged_at`).all(this.sessionId, eventType);
    }
    /**
     * Close the NDJSON write stream.
     */
    close() {
        if (this.ndjsonStream) {
            this.ndjsonStream.end();
            this.ndjsonStream = null;
        }
    }
}
exports.AuditRepository = AuditRepository;
//# sourceMappingURL=audit-repo.js.map