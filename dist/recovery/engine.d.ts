/**
 * AUTONOMOUS MODE — Recovery Engine
 *
 * 7-step recovery flow: DETECT → ISOLATE → SPAWN RECOVERY AGENT →
 * EVALUATE PLAN → APPLY REPAIR → REASSESS DOWNSTREAM → IMPROVE
 */
import { TaskRepository } from '../db/repositories/task-repo';
import { EvidenceRepository } from '../db/repositories/evidence-repo';
import { AuditRepository } from '../db/repositories/audit-repo';
export interface RecoveryPlan {
    steps: Array<{
        description: string;
        toolHint: string;
    }>;
    estimatedRisk: number;
}
export declare class RecoveryEngine {
    private taskRepo;
    private evidenceRepo;
    private auditRepo;
    private previousPlans;
    constructor(taskRepo: TaskRepository, evidenceRepo: EvidenceRepository, auditRepo: AuditRepository);
    /**
     * Step 1: DETECT — Identify the failed task and gather failure evidence.
     */
    detectFailure(taskId: string): {
        task: ReturnType<TaskRepository['getTask']>;
        failureEvidence: ReturnType<EvidenceRepository['getFailingEvidence']>;
        retryCount: number;
    };
    /**
     * Step 2: ISOLATE — Block downstream tasks to prevent cascading failures.
     */
    isolateDownstream(taskId: string): string[];
    /**
     * Step 4: EVALUATE PLAN — Check if a repair plan is a duplicate.
     */
    isDuplicatePlan(taskId: string, plan: RecoveryPlan): boolean;
    /**
     * Record a plan to prevent duplicates.
     */
    recordPlan(taskId: string, plan: RecoveryPlan): void;
    /**
     * Step 5: APPLY REPAIR — Transition task to REPAIRING state.
     */
    applyRepair(taskId: string): void;
    /**
     * Step 6: REASSESS DOWNSTREAM — Unblock downstream tasks after repair.
     */
    reassessDownstream(taskId: string): string[];
    /**
     * Check if a task should escalate to human.
     */
    shouldEscalate(taskId: string, maxRetries: number): boolean;
}
//# sourceMappingURL=engine.d.ts.map