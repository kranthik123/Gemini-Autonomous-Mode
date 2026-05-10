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
  steps: Array<{ description: string; toolHint: string }>;
  estimatedRisk: number;
}

export class RecoveryEngine {
  private previousPlans: Map<string, string[]> = new Map(); // taskId → plan hashes

  constructor(
    private taskRepo: TaskRepository,
    private evidenceRepo: EvidenceRepository,
    private auditRepo: AuditRepository
  ) {}

  /**
   * Step 1: DETECT — Identify the failed task and gather failure evidence.
   */
  detectFailure(taskId: string): {
    task: ReturnType<TaskRepository['getTask']>;
    failureEvidence: ReturnType<EvidenceRepository['getFailingEvidence']>;
    retryCount: number;
  } {
    const task = this.taskRepo.getTask(taskId);
    if (!task) throw new Error(`Task not found: ${taskId}`);

    const failureEvidence = this.evidenceRepo.getFailingEvidence(taskId);
    return { task, failureEvidence, retryCount: task.retry_count };
  }

  /**
   * Step 2: ISOLATE — Block downstream tasks to prevent cascading failures.
   */
  isolateDownstream(taskId: string): string[] {
    const downstream = this.taskRepo.getDownstreamTasks(taskId);
    const blocked: string[] = [];

    for (const task of downstream) {
      if (!['BLOCKED', 'COMPLETE', 'WAIVED', 'FAILED'].includes(task.execution_state)) {
        try {
          this.taskRepo.transitionState(task.task_id, 'BLOCKED' as any, 'RECOVERY_ENGINE', `Blocked due to upstream failure: ${taskId}`);
          blocked.push(task.task_id);
        } catch {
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
  isDuplicatePlan(taskId: string, plan: RecoveryPlan): boolean {
    const planHash = JSON.stringify(plan.steps.map(s => s.description).sort());
    const previous = this.previousPlans.get(taskId) ?? [];
    return previous.includes(planHash);
  }

  /**
   * Record a plan to prevent duplicates.
   */
  recordPlan(taskId: string, plan: RecoveryPlan): void {
    const planHash = JSON.stringify(plan.steps.map(s => s.description).sort());
    const previous = this.previousPlans.get(taskId) ?? [];
    previous.push(planHash);
    this.previousPlans.set(taskId, previous);
  }

  /**
   * Step 5: APPLY REPAIR — Transition task to REPAIRING state.
   */
  applyRepair(taskId: string): void {
    this.taskRepo.transitionState(taskId, 'REPAIRING' as any, 'RECOVERY_ENGINE', 'Applying repair plan');
    this.taskRepo.incrementRetryCount(taskId);
  }

  /**
   * Step 6: REASSESS DOWNSTREAM — Unblock downstream tasks after repair.
   */
  reassessDownstream(taskId: string): string[] {
    const downstream = this.taskRepo.getDownstreamTasks(taskId);
    const unblocked: string[] = [];

    for (const task of downstream) {
      if (task.execution_state === 'BLOCKED' && this.taskRepo.isReady(task.task_id)) {
        try {
          this.taskRepo.transitionState(task.task_id, 'READY' as any, 'RECOVERY_ENGINE', `Upstream ${taskId} repaired`);
          unblocked.push(task.task_id);
        } catch {
          // May not be able to transition
        }
      }
    }

    return unblocked;
  }

  /**
   * Check if a task should escalate to human.
   */
  shouldEscalate(taskId: string, maxRetries: number): boolean {
    const task = this.taskRepo.getTask(taskId);
    if (!task) return true;
    return task.retry_count >= maxRetries;
  }
}
