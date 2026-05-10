/**
 * AUTONOMOUS MODE — Task Scheduler
 *
 * Manages the execution queue, identifies tasks ready for execution,
 * enforces concurrency limits, and detects file conflicts.
 */
import { TaskRepository, TaskNodeRow } from '../db/repositories/task-repo';
import { AutonomousConfig } from '../config/defaults';
export interface SchedulerDecision {
    action: 'SPAWN_PLANNER' | 'SPAWN_EXECUTOR' | 'SPAWN_VALIDATOR' | 'SPAWN_VERIFIER' | 'SPAWN_RECOVERY' | 'SPAWN_CONVERGENCE_MONITOR' | 'ADVANCE_STATE' | 'ESCALATE' | 'WAIT' | 'COMPLETE';
    taskId?: string;
    reason: string;
}
export interface ConcurrencyState {
    plannerActive: number;
    executorActive: number;
    validatorActive: number;
    verifierActive: number;
    recoveryActive: number;
    convergenceMonitorActive: number;
}
export declare class Scheduler {
    private taskRepo;
    private config;
    constructor(taskRepo: TaskRepository, config: AutonomousConfig);
    evaluate(sessionId: string, concurrency: ConcurrencyState): SchedulerDecision[];
    prioritizeTasks(tasks: TaskNodeRow[]): TaskNodeRow[];
}
//# sourceMappingURL=scheduler.d.ts.map