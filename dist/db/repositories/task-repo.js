"use strict";
/**
 * AUTONOMOUS MODE — Task Repository
 *
 * CRUD for task_nodes and task_dependencies tables.
 * Enforces the task state machine with forbidden transition checks.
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
exports.TaskRepository = void 0;
const crypto = __importStar(require("crypto"));
const schema_1 = require("../schema");
// ──────────────────────────────────────────
// Repository
// ──────────────────────────────────────────
class TaskRepository {
    db;
    constructor(db) {
        this.db = db;
    }
    /**
     * Generate a UUID for task IDs.
     */
    uuid() {
        return crypto.randomUUID();
    }
    // ── Task Node CRUD ──
    createTask(params) {
        const now = new Date().toISOString();
        const taskId = this.uuid();
        const row = {
            task_id: taskId,
            session_id: params.sessionId,
            parent_task_id: params.parentTaskId ?? null,
            description: params.description,
            created_at: now,
            updated_at: now,
            execution_state: 'DISCOVERED',
            validation_state: 'PENDING',
            verification_state: 'PENDING',
            confidence_score: 0.0,
            risk_score: params.riskScore ?? 0.5,
            convergence_status: 'OPEN',
            retry_count: 0,
            max_retries: params.maxRetries ?? 5,
            blocking_conditions: null,
            requirements: JSON.stringify(params.requirements ?? []),
            acceptance_criteria: JSON.stringify(params.acceptanceCriteria ?? []),
            discovered_by: params.discoveredBy,
            target_files: JSON.stringify(params.targetFiles ?? []),
            waiver_reason: null,
        };
        this.db.prepare(`
      INSERT INTO task_nodes (
        task_id, session_id, parent_task_id, description,
        created_at, updated_at, execution_state, validation_state,
        verification_state, confidence_score, risk_score, convergence_status,
        retry_count, max_retries, blocking_conditions, requirements,
        acceptance_criteria, discovered_by, target_files, waiver_reason
      ) VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?)
    `).run(row.task_id, row.session_id, row.parent_task_id, row.description, row.created_at, row.updated_at, row.execution_state, row.validation_state, row.verification_state, row.confidence_score, row.risk_score, row.convergence_status, row.retry_count, row.max_retries, row.blocking_conditions, row.requirements, row.acceptance_criteria, row.discovered_by, row.target_files, row.waiver_reason);
        return row;
    }
    getTask(taskId) {
        return this.db.prepare(`SELECT * FROM task_nodes WHERE task_id = ?`).get(taskId);
    }
    getTasksBySession(sessionId) {
        return this.db.prepare(`SELECT * FROM task_nodes WHERE session_id = ? ORDER BY created_at`).all(sessionId);
    }
    getTasksByState(sessionId, state) {
        return this.db.prepare(`SELECT * FROM task_nodes WHERE session_id = ? AND execution_state = ?`).all(sessionId, state);
    }
    getChildTasks(parentTaskId) {
        return this.db.prepare(`SELECT * FROM task_nodes WHERE parent_task_id = ?`).all(parentTaskId);
    }
    /**
     * Transition a task's execution state with full validation.
     * Records the transition in the state_transitions table.
     * Throws if the transition is forbidden.
     */
    transitionState(taskId, toState, triggeredBy, reason) {
        const task = this.getTask(taskId);
        if (!task) {
            throw new Error(`Task not found: ${taskId}`);
        }
        const fromState = task.execution_state;
        // Check forbidden: COMPLETE only from VERIFIED
        if (toState === 'COMPLETE' && fromState !== 'VERIFIED') {
            throw new Error(`FORBIDDEN TRANSITION: ${fromState} → COMPLETE. Only VERIFIED → COMPLETE is permitted.`);
        }
        // Check permitted transitions
        const allowed = schema_1.PERMITTED_TRANSITIONS.get(fromState);
        if (!allowed || !allowed.includes(toState)) {
            throw new Error(`INVALID TRANSITION: ${fromState} → ${toState}. Permitted from ${fromState}: [${allowed?.join(', ') ?? 'none'}]`);
        }
        const now = new Date().toISOString();
        const transitionId = this.uuid();
        this.db.transaction(() => {
            // Update task state
            this.db.prepare(`
        UPDATE task_nodes SET execution_state = ?, updated_at = ? WHERE task_id = ?
      `).run(toState, now, taskId);
            // Record transition
            this.db.prepare(`
        INSERT INTO state_transitions (
          transition_id, task_id, from_state, to_state,
          transitioned_at, triggered_by, reason
        ) VALUES (?, ?, ?, ?, ?, ?, ?)
      `).run(transitionId, taskId, fromState, toState, now, triggeredBy, reason);
        })();
    }
    updateConfidence(taskId, score) {
        this.db.prepare(`
      UPDATE task_nodes SET confidence_score = ?, updated_at = ? WHERE task_id = ?
    `).run(Math.max(0, Math.min(1, score)), new Date().toISOString(), taskId);
    }
    updateRiskScore(taskId, score) {
        this.db.prepare(`
      UPDATE task_nodes SET risk_score = ?, updated_at = ? WHERE task_id = ?
    `).run(Math.max(0, Math.min(1, score)), new Date().toISOString(), taskId);
    }
    updateValidationState(taskId, state) {
        this.db.prepare(`
      UPDATE task_nodes SET validation_state = ?, updated_at = ? WHERE task_id = ?
    `).run(state, new Date().toISOString(), taskId);
    }
    updateVerificationState(taskId, state) {
        this.db.prepare(`
      UPDATE task_nodes SET verification_state = ?, updated_at = ? WHERE task_id = ?
    `).run(state, new Date().toISOString(), taskId);
    }
    incrementRetryCount(taskId) {
        const now = new Date().toISOString();
        this.db.prepare(`
      UPDATE task_nodes SET retry_count = retry_count + 1, updated_at = ? WHERE task_id = ?
    `).run(now, taskId);
        const task = this.getTask(taskId);
        return task?.retry_count ?? 0;
    }
    setBlockingConditions(taskId, conditions) {
        this.db.prepare(`
      UPDATE task_nodes SET blocking_conditions = ?, updated_at = ? WHERE task_id = ?
    `).run(JSON.stringify(conditions), new Date().toISOString(), taskId);
    }
    setTargetFiles(taskId, files) {
        this.db.prepare(`
      UPDATE task_nodes SET target_files = ?, updated_at = ? WHERE task_id = ?
    `).run(JSON.stringify(files), new Date().toISOString(), taskId);
    }
    // ── Task Dependencies ──
    addDependency(taskId, dependsOnId, type) {
        const depId = this.uuid();
        this.db.prepare(`
      INSERT INTO task_dependencies (dependency_id, task_id, depends_on_id, dependency_type, resolved)
      VALUES (?, ?, ?, ?, 0)
    `).run(depId, taskId, dependsOnId, type);
        return depId;
    }
    resolveDependency(dependencyId) {
        this.db.prepare(`
      UPDATE task_dependencies SET resolved = 1 WHERE dependency_id = ?
    `).run(dependencyId);
    }
    getDependencies(taskId) {
        return this.db.prepare(`SELECT * FROM task_dependencies WHERE task_id = ?`).all(taskId);
    }
    getUnresolvedDependencies(taskId) {
        return this.db.prepare(`SELECT * FROM task_dependencies WHERE task_id = ? AND resolved = 0`).all(taskId);
    }
    getDependents(taskId) {
        return this.db.prepare(`SELECT * FROM task_dependencies WHERE depends_on_id = ?`).all(taskId);
    }
    /**
     * Check if a task is ready — all HARD dependencies resolved.
     */
    isReady(taskId) {
        const unresolved = this.db.prepare(`
      SELECT COUNT(*) as count FROM task_dependencies
      WHERE task_id = ? AND resolved = 0 AND dependency_type = 'HARD'
    `).get(taskId);
        return unresolved.count === 0;
    }
    /**
     * Get all task nodes that have overlapping target files with the given files.
     * Used for executor file conflict detection.
     */
    getTasksWithFileOverlap(sessionId, files, excludeTaskId) {
        const activeTasks = this.db.prepare(`
      SELECT * FROM task_nodes
      WHERE session_id = ? AND execution_state = 'EXECUTING'
      ${excludeTaskId ? 'AND task_id != ?' : ''}
    `).all(...(excludeTaskId ? [sessionId, excludeTaskId] : [sessionId]));
        return activeTasks.filter((task) => {
            const taskFiles = JSON.parse(task.target_files || '[]');
            return taskFiles.some((f) => files.includes(f));
        });
    }
    /**
     * Get downstream tasks (transitive dependents) of a failed task.
     * Used by recovery engine to block downstream work.
     */
    getDownstreamTasks(taskId) {
        const visited = new Set();
        const result = [];
        const queue = [taskId];
        while (queue.length > 0) {
            const current = queue.shift();
            const dependents = this.getDependents(current);
            for (const dep of dependents) {
                if (!visited.has(dep.task_id)) {
                    visited.add(dep.task_id);
                    const task = this.getTask(dep.task_id);
                    if (task) {
                        result.push(task);
                        queue.push(dep.task_id);
                    }
                }
            }
        }
        return result;
    }
    // ── Aggregate Queries ──
    getTaskCounts(sessionId) {
        const rows = this.db.prepare(`
      SELECT execution_state, COUNT(*) as count
      FROM task_nodes WHERE session_id = ?
      GROUP BY execution_state
    `).all(sessionId);
        const counts = { TOTAL: 0 };
        for (const row of rows) {
            counts[row.execution_state] = row.count;
            counts.TOTAL += row.count;
        }
        return counts;
    }
}
exports.TaskRepository = TaskRepository;
//# sourceMappingURL=task-repo.js.map