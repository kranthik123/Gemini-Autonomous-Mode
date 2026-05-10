"use strict";
/**
 * AUTONOMOUS MODE — Recovery Engine
 *
 * 7-step recovery flow: DETECT → ISOLATE → SPAWN RECOVERY AGENT →
 * EVALUATE PLAN → APPLY REPAIR → REASSESS DOWNSTREAM → IMPROVE
 */
Object.defineProperty(exports, "__esModule", { value: true });
exports.RecoveryEngine = void 0;
class RecoveryEngine {
    taskRepo;
    evidenceRepo;
    auditRepo;
    previousPlans = new Map(); // taskId → plan hashes
    constructor(taskRepo, evidenceRepo, auditRepo) {
        this.taskRepo = taskRepo;
        this.evidenceRepo = evidenceRepo;
        this.auditRepo = auditRepo;
    }
    /**
     * Step 1: DETECT — Identify the failed task and gather failure evidence.
     */
    detectFailure(taskId) {
        const task = this.taskRepo.getTask(taskId);
        if (!task)
            throw new Error(`Task not found: ${taskId}`);
        const failureEvidence = this.evidenceRepo.getFailingEvidence(taskId);
        return { task, failureEvidence, retryCount: task.retry_count };
    }
    /**
     * Step 2: ISOLATE — Block downstream tasks to prevent cascading failures.
     */
    isolateDownstream(taskId) {
        const downstream = this.taskRepo.getDownstreamTasks(taskId);
        const blocked = [];
        for (const task of downstream) {
            if (!['BLOCKED', 'COMPLETE', 'WAIVED', 'FAILED'].includes(task.execution_state)) {
                try {
                    this.taskRepo.transitionState(task.task_id, 'BLOCKED', 'RECOVERY_ENGINE', `Blocked due to upstream failure: ${taskId}`);
                    blocked.push(task.task_id);
                }
                catch {
                    // Task may already be in a state that can't transition to BLOCKED
                }
            }
        }
        this.auditRepo.log({
            eventType: 'RECOVERY_INITIATED',
            taskId,
            agentRole: 'RECOVERY_AGENT',
            summary: `Isolated ${blocked.length} downstream tasks`,
            payload: { blockedTasks: blocked },
        });
        return blocked;
    }
    /**
     * Step 4: EVALUATE PLAN — Check if a repair plan is a duplicate.
     */
    isDuplicatePlan(taskId, plan) {
        const planHash = JSON.stringify(plan.steps.map(s => s.description).sort());
        const previous = this.previousPlans.get(taskId) ?? [];
        return previous.includes(planHash);
    }
    /**
     * Record a plan to prevent duplicates.
     */
    recordPlan(taskId, plan) {
        const planHash = JSON.stringify(plan.steps.map(s => s.description).sort());
        const previous = this.previousPlans.get(taskId) ?? [];
        previous.push(planHash);
        this.previousPlans.set(taskId, previous);
    }
    /**
     * Step 5: APPLY REPAIR — Transition task to REPAIRING state.
     */
    applyRepair(taskId) {
        this.taskRepo.transitionState(taskId, 'REPAIRING', 'RECOVERY_ENGINE', 'Applying repair plan');
        this.taskRepo.incrementRetryCount(taskId);
    }
    /**
     * Step 6: REASSESS DOWNSTREAM — Unblock downstream tasks after repair.
     */
    reassessDownstream(taskId) {
        const downstream = this.taskRepo.getDownstreamTasks(taskId);
        const unblocked = [];
        for (const task of downstream) {
            if (task.execution_state === 'BLOCKED' && this.taskRepo.isReady(task.task_id)) {
                try {
                    this.taskRepo.transitionState(task.task_id, 'READY', 'RECOVERY_ENGINE', `Upstream ${taskId} repaired`);
                    unblocked.push(task.task_id);
                }
                catch {
                    // May not be able to transition
                }
            }
        }
        return unblocked;
    }
    /**
     * Check if a task should escalate to human.
     */
    shouldEscalate(taskId, maxRetries) {
        const task = this.taskRepo.getTask(taskId);
        if (!task)
            return true;
        return task.retry_count >= maxRetries;
    }
}
exports.RecoveryEngine = RecoveryEngine;
//# sourceMappingURL=engine.js.map