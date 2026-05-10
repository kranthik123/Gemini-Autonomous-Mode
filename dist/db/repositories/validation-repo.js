"use strict";
/**
 * AUTONOMOUS MODE — Validation Results Repository
 *
 * CRUD for validation_results table.
 * Records per-layer validation verdicts for each task.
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
exports.ValidationRepository = void 0;
const crypto = __importStar(require("crypto"));
// ──────────────────────────────────────────
// Repository
// ──────────────────────────────────────────
class ValidationRepository {
    db;
    constructor(db) {
        this.db = db;
    }
    create(params) {
        const resultId = crypto.randomUUID();
        const now = new Date().toISOString();
        const row = {
            result_id: resultId,
            task_id: params.taskId,
            evidence_id: params.evidenceId,
            validation_layer: params.validationLayer,
            layer_name: params.layerName,
            verdict: params.verdict,
            skip_reason: params.skipReason ?? null,
            failure_detail: params.failureDetail ?? null,
            ran_at: now,
        };
        this.db.prepare(`
      INSERT INTO validation_results (
        result_id, task_id, evidence_id, validation_layer,
        layer_name, verdict, skip_reason, failure_detail, ran_at
      ) VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?)
    `).run(row.result_id, row.task_id, row.evidence_id, row.validation_layer, row.layer_name, row.verdict, row.skip_reason, row.failure_detail, row.ran_at);
        return row;
    }
    getByTask(taskId) {
        return this.db.prepare(`SELECT * FROM validation_results WHERE task_id = ? ORDER BY validation_layer`).all(taskId);
    }
    getByLayer(taskId, layer) {
        return this.db.prepare(`SELECT * FROM validation_results WHERE task_id = ? AND validation_layer = ?`).all(taskId, layer);
    }
    getLatestByLayer(taskId, layer) {
        return this.db.prepare(`SELECT * FROM validation_results WHERE task_id = ? AND validation_layer = ? ORDER BY ran_at DESC LIMIT 1`).get(taskId, layer);
    }
    /**
     * Check if all required layers passed for a task.
     */
    allRequiredLayersPassed(taskId, requiredLayers) {
        for (const layer of requiredLayers) {
            const latest = this.getLatestByLayer(taskId, layer);
            if (!latest || (latest.verdict !== 'PASS' && latest.verdict !== 'NOT_APPLICABLE')) {
                return false;
            }
        }
        return true;
    }
    /**
     * Get a summary of validation results for display.
     */
    getSummary(taskId) {
        const rows = this.db.prepare(`
      SELECT verdict, COUNT(*) as count
      FROM validation_results WHERE task_id = ?
      GROUP BY verdict
    `).all(taskId);
        const summary = { total: 0, passed: 0, failed: 0, skipped: 0, notApplicable: 0 };
        for (const row of rows) {
            summary.total += row.count;
            switch (row.verdict) {
                case 'PASS':
                    summary.passed = row.count;
                    break;
                case 'FAIL':
                    summary.failed = row.count;
                    break;
                case 'SKIPPED':
                    summary.skipped = row.count;
                    break;
                case 'NOT_APPLICABLE':
                    summary.notApplicable = row.count;
                    break;
            }
        }
        return summary;
    }
    /**
     * Get all failed validations for a task (used by recovery engine).
     */
    getFailures(taskId) {
        return this.db.prepare(`SELECT * FROM validation_results WHERE task_id = ? AND verdict = 'FAIL' ORDER BY validation_layer`).all(taskId);
    }
    /**
     * Clear all validation results for a task (used when re-running after repair).
     */
    clearForTask(taskId) {
        this.db.prepare(`DELETE FROM validation_results WHERE task_id = ?`).run(taskId);
    }
}
exports.ValidationRepository = ValidationRepository;
//# sourceMappingURL=validation-repo.js.map