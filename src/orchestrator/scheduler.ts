/**
 * AUTONOMOUS MODE — Task Scheduler
 *
 * Manages the execution queue, identifies tasks ready for execution,
 * enforces concurrency limits, and detects file conflicts.
 */

import { TaskRepository, TaskNodeRow, ExecutionState } from '../db/repositories/task-repo';
import { AutonomousConfig } from '../config/defaults';

export interface SchedulerDecision {
  action: 'SPAWN_PLANNER' | 'SPAWN_EXECUTOR' | 'SPAWN_VALIDATOR' | 'SPAWN_VERIFIER'
        | 'SPAWN_RECOVERY' | 'SPAWN_CONVERGENCE_MONITOR' | 'ADVANCE_STATE'
        | 'ESCALATE' | 'WAIT' | 'COMPLETE';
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

export class Scheduler {
  constructor(
    private taskRepo: TaskRepository,
    private config: AutonomousConfig
  ) {}

  evaluate(sessionId: string, concurrency: ConcurrencyState): SchedulerDecision[] {
    const decisions: SchedulerDecision[] = [];

    // 1. DISCOVERED → plan
    const discovered = this.taskRepo.getTasksByState(sessionId, 'DISCOVERED' as ExecutionState);
    if (discovered.length > 0 && concurrency.plannerActive < 1) {
      decisions.push({ action: 'ADVANCE_STATE', taskId: discovered[0].task_id, reason: 'Advance to ANALYZING' });
      decisions.push({ action: 'SPAWN_PLANNER', taskId: discovered[0].task_id, reason: `Plan: ${discovered[0].description.slice(0,60)}` });
    }

    // 2. PLANNED → READY if deps resolved
    for (const t of this.taskRepo.getTasksByState(sessionId, 'PLANNED' as ExecutionState)) {
      decisions.push({ action: 'ADVANCE_STATE', taskId: t.task_id, reason: this.taskRepo.isReady(t.task_id) ? 'Deps resolved → READY' : 'Deps unresolved → BLOCKED' });
    }

    // 3. READY → execute
    const ready = this.taskRepo.getTasksByState(sessionId, 'READY' as ExecutionState);
    const slots = this.config.execution.max_concurrent_executors - concurrency.executorActive;
    for (let i = 0; i < Math.min(ready.length, slots); i++) {
      const files: string[] = JSON.parse(ready[i].target_files || '[]');
      const conflicts = this.taskRepo.getTasksWithFileOverlap(sessionId, files, ready[i].task_id);
      if (conflicts.length > 0) { decisions.push({ action: 'WAIT', taskId: ready[i].task_id, reason: 'File conflict' }); continue; }
      decisions.push({ action: 'SPAWN_EXECUTOR', taskId: ready[i].task_id, reason: `Execute: ${ready[i].description.slice(0,60)}` });
    }

    // 4. VALIDATING → validate
    const validating = this.taskRepo.getTasksByState(sessionId, 'VALIDATING' as ExecutionState);
    const vSlots = this.config.execution.max_concurrent_validators - concurrency.validatorActive;
    for (let i = 0; i < Math.min(validating.length, vSlots); i++) {
      decisions.push({ action: 'SPAWN_VALIDATOR', taskId: validating[i].task_id, reason: `Validate: ${validating[i].description.slice(0,60)}` });
    }

    // 5. VERIFYING → verify
    for (const t of this.taskRepo.getTasksByState(sessionId, 'VERIFYING' as ExecutionState)) {
      if (concurrency.verifierActive < 1) {
        decisions.push({ action: 'SPAWN_VERIFIER', taskId: t.task_id, reason: `Verify: ${t.description.slice(0,60)}` });
      }
    }

    // 6. FAILED → recover or escalate
    for (const t of this.taskRepo.getTasksByState(sessionId, 'FAILED' as ExecutionState)) {
      if (t.retry_count >= t.max_retries) { decisions.push({ action: 'ESCALATE', taskId: t.task_id, reason: `Max retries (${t.retry_count}/${t.max_retries})` }); continue; }
      if (concurrency.recoveryActive < 1) { decisions.push({ action: 'SPAWN_RECOVERY', taskId: t.task_id, reason: `Recover: ${t.description.slice(0,60)}` }); }
    }

    // 7. BLOCKED → check if unblocked
    for (const t of this.taskRepo.getTasksByState(sessionId, 'BLOCKED' as ExecutionState)) {
      if (this.taskRepo.isReady(t.task_id)) { decisions.push({ action: 'ADVANCE_STATE', taskId: t.task_id, reason: 'Unblocked → READY' }); }
    }

    // 8. VERIFIED → COMPLETE
    for (const t of this.taskRepo.getTasksByState(sessionId, 'VERIFIED' as ExecutionState)) {
      decisions.push({ action: 'ADVANCE_STATE', taskId: t.task_id, reason: 'Verified → COMPLETE' });
    }

    // 9. Session convergence
    if (decisions.length === 0) {
      const all = this.taskRepo.getTasksBySession(sessionId);
      const done = all.every(t => t.execution_state === 'COMPLETE' || t.execution_state === 'WAIVED');
      if (done && all.length > 0) { decisions.push({ action: 'COMPLETE', reason: 'All tasks complete' }); }
      else if (concurrency.convergenceMonitorActive < 1) { decisions.push({ action: 'SPAWN_CONVERGENCE_MONITOR', reason: 'Convergence check' }); }
      else { decisions.push({ action: 'WAIT', reason: 'Waiting for active agents' }); }
    }

    return decisions;
  }

  prioritizeTasks(tasks: TaskNodeRow[]): TaskNodeRow[] {
    return [...tasks].sort((a, b) => {
      if (a.risk_score !== b.risk_score) return b.risk_score - a.risk_score;
      return new Date(a.created_at).getTime() - new Date(b.created_at).getTime();
    });
  }
}
