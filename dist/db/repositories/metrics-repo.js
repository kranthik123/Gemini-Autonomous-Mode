"use strict";
/**
 * AUTONOMOUS MODE — Completion Metrics Repository
 *
 * CRUD for the completion_metrics table.
 * Stores snapshots of all 10 completion metrics.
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
exports.MetricsRepository = void 0;
const crypto = __importStar(require("crypto"));
// ──────────────────────────────────────────
// Repository
// ──────────────────────────────────────────
class MetricsRepository {
    db;
    constructor(db) {
        this.db = db;
    }
    record(sessionId, snapshot) {
        const metricId = crypto.randomUUID();
        const now = new Date().toISOString();
        const row = {
            metric_id: metricId,
            session_id: sessionId,
            recorded_at: now,
            execution_pct: snapshot.executionPct,
            validation_pct: snapshot.validationPct,
            verification_pct: snapshot.verificationPct,
            dependency_pct: snapshot.dependencyPct,
            confidence_weighted_pct: snapshot.confidenceWeightedPct,
            risk_adjusted_pct: snapshot.riskAdjustedPct,
            convergence_stability_pct: snapshot.convergenceStabilityPct,
            requirement_coverage_pct: snapshot.requirementCoveragePct,
            edge_case_coverage_pct: snapshot.edgeCaseCoveragePct,
            recovery_readiness_pct: snapshot.recoveryReadinessPct,
        };
        this.db.prepare(`
      INSERT INTO completion_metrics (
        metric_id, session_id, recorded_at,
        execution_pct, validation_pct, verification_pct,
        dependency_pct, confidence_weighted_pct, risk_adjusted_pct,
        convergence_stability_pct, requirement_coverage_pct,
        edge_case_coverage_pct, recovery_readiness_pct
      ) VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?)
    `).run(row.metric_id, row.session_id, row.recorded_at, row.execution_pct, row.validation_pct, row.verification_pct, row.dependency_pct, row.confidence_weighted_pct, row.risk_adjusted_pct, row.convergence_stability_pct, row.requirement_coverage_pct, row.edge_case_coverage_pct, row.recovery_readiness_pct);
        return row;
    }
    getLatest(sessionId) {
        return this.db.prepare(`SELECT * FROM completion_metrics WHERE session_id = ? ORDER BY recorded_at DESC LIMIT 1`).get(sessionId);
    }
    getAll(sessionId) {
        return this.db.prepare(`SELECT * FROM completion_metrics WHERE session_id = ? ORDER BY recorded_at`).all(sessionId);
    }
    /**
     * Get the last N snapshots for trend analysis.
     */
    getRecent(sessionId, count) {
        return this.db.prepare(`SELECT * FROM completion_metrics WHERE session_id = ? ORDER BY recorded_at DESC LIMIT ?`).all(sessionId, count);
    }
    /**
     * Check if all metrics are at 100%.
     */
    isFullyComplete(sessionId) {
        const latest = this.getLatest(sessionId);
        if (!latest)
            return false;
        return (latest.execution_pct >= 100 &&
            latest.validation_pct >= 100 &&
            latest.verification_pct >= 100 &&
            latest.dependency_pct >= 100 &&
            latest.confidence_weighted_pct >= 100 &&
            latest.risk_adjusted_pct >= 100 &&
            latest.convergence_stability_pct >= 100 &&
            latest.requirement_coverage_pct >= 100 &&
            latest.edge_case_coverage_pct >= 100 &&
            latest.recovery_readiness_pct >= 100);
    }
}
exports.MetricsRepository = MetricsRepository;
//# sourceMappingURL=metrics-repo.js.map