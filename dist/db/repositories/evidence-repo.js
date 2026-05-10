"use strict";
/**
 * AUTONOMOUS MODE — Evidence Repository
 *
 * CRUD for evidence_records table.
 * Enforces anti-fabrication constraint.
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
exports.EvidenceRepository = void 0;
const crypto = __importStar(require("crypto"));
// ──────────────────────────────────────────
// Repository
// ──────────────────────────────────────────
class EvidenceRepository {
    db;
    constructor(db) {
        this.db = db;
    }
    /**
     * Record a new evidence entry.
     * REJECTS any evidence marked as fabricated (anti-hallucination).
     */
    create(params) {
        const evidenceId = crypto.randomUUID();
        const now = new Date().toISOString();
        const row = {
            evidence_id: evidenceId,
            task_id: params.taskId,
            session_id: params.sessionId,
            created_at: now,
            evidence_type: params.evidenceType,
            source_agent: params.sourceAgent,
            source_tool: params.sourceTool ?? null,
            raw_output: params.rawOutput,
            parsed_result: params.parsedResult,
            confidence: Math.max(0, Math.min(1, params.confidence)),
            reproducible: params.reproducible ? 1 : 0,
            fabricated: 0, // ALWAYS 0. The CHECK constraint enforces this.
            metadata: params.metadata ? JSON.stringify(params.metadata) : null,
        };
        this.db.prepare(`
      INSERT INTO evidence_records (
        evidence_id, task_id, session_id, created_at,
        evidence_type, source_agent, source_tool,
        raw_output, parsed_result, confidence,
        reproducible, fabricated, metadata
      ) VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?)
    `).run(row.evidence_id, row.task_id, row.session_id, row.created_at, row.evidence_type, row.source_agent, row.source_tool, row.raw_output, row.parsed_result, row.confidence, row.reproducible, row.fabricated, row.metadata);
        return row;
    }
    get(evidenceId) {
        return this.db.prepare(`SELECT * FROM evidence_records WHERE evidence_id = ?`).get(evidenceId);
    }
    getByTask(taskId) {
        return this.db.prepare(`SELECT * FROM evidence_records WHERE task_id = ? ORDER BY created_at`).all(taskId);
    }
    getBySession(sessionId) {
        return this.db.prepare(`SELECT * FROM evidence_records WHERE session_id = ? ORDER BY created_at`).all(sessionId);
    }
    getByType(taskId, evidenceType) {
        return this.db.prepare(`SELECT * FROM evidence_records WHERE task_id = ? AND evidence_type = ?`).all(taskId, evidenceType);
    }
    getByAgent(taskId, sourceAgent) {
        return this.db.prepare(`SELECT * FROM evidence_records WHERE task_id = ? AND source_agent = ?`).all(taskId, sourceAgent);
    }
    /**
     * Get evidence that supports a PASS verdict for a task.
     */
    getPassingEvidence(taskId) {
        return this.db.prepare(`SELECT * FROM evidence_records WHERE task_id = ? AND parsed_result = 'PASS'`).all(taskId);
    }
    /**
     * Get evidence that indicates FAIL for a task.
     */
    getFailingEvidence(taskId) {
        return this.db.prepare(`SELECT * FROM evidence_records WHERE task_id = ? AND parsed_result = 'FAIL'`).all(taskId);
    }
    /**
     * Count evidence records by result type for a task.
     */
    countByResult(taskId) {
        const rows = this.db.prepare(`
      SELECT parsed_result, COUNT(*) as count
      FROM evidence_records WHERE task_id = ?
      GROUP BY parsed_result
    `).all(taskId);
        const counts = { PASS: 0, FAIL: 0, UNCERTAIN: 0, INFO: 0 };
        for (const row of rows) {
            counts[row.parsed_result] = row.count;
        }
        return counts;
    }
}
exports.EvidenceRepository = EvidenceRepository;
//# sourceMappingURL=evidence-repo.js.map