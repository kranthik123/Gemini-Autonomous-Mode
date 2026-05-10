/**
 * AUTONOMOUS MODE — Task Repository
 *
 * CRUD for task_nodes and task_dependencies tables.
 * Enforces the task state machine with forbidden transition checks.
 */
import Database from 'better-sqlite3';
export type ExecutionState = 'UNDISCOVERED' | 'DISCOVERED' | 'ANALYZING' | 'PLANNED' | 'READY' | 'EXECUTING' | 'BLOCKED' | 'VALIDATING' | 'FAILED' | 'REPAIRING' | 'VERIFYING' | 'VERIFIED' | 'COMPLETE' | 'REOPENED' | 'WAIVED';
export type ValidationState = 'PENDING' | 'PARTIAL' | 'PASSED' | 'FAILED';
export type VerificationState = 'PENDING' | 'PASSED' | 'FAILED' | 'UNCERTAIN';
export type ConvergenceStatus = 'OPEN' | 'CONVERGING' | 'STABLE' | 'CLOSED';
export type DiscoveredBy = 'PLANNER' | 'EXECUTOR' | 'VERIFIER' | 'USER' | 'RECOVERY_AGENT';
export type DependencyType = 'HARD' | 'SOFT';
export interface TaskNodeRow {
    task_id: string;
    session_id: string;
    parent_task_id: string | null;
    description: string;
    created_at: string;
    updated_at: string;
    execution_state: ExecutionState;
    validation_state: ValidationState;
    verification_state: VerificationState;
    confidence_score: number;
    risk_score: number;
    convergence_status: ConvergenceStatus;
    retry_count: number;
    max_retries: number;
    blocking_conditions: string | null;
    requirements: string;
    acceptance_criteria: string;
    discovered_by: DiscoveredBy;
    target_files: string;
    waiver_reason: string | null;
}
export interface TaskDependencyRow {
    dependency_id: string;
    task_id: string;
    depends_on_id: string;
    dependency_type: DependencyType;
    resolved: number;
}
export declare class TaskRepository {
    private db;
    constructor(db: Database.Database);
    /**
     * Generate a UUID for task IDs.
     */
    private uuid;
    createTask(params: {
        sessionId: string;
        parentTaskId?: string;
        description: string;
        discoveredBy: DiscoveredBy;
        requirements?: string[];
        acceptanceCriteria?: string[];
        maxRetries?: number;
        riskScore?: number;
        targetFiles?: string[];
    }): TaskNodeRow;
    getTask(taskId: string): TaskNodeRow | undefined;
    getTasksBySession(sessionId: string): TaskNodeRow[];
    getTasksByState(sessionId: string, state: ExecutionState): TaskNodeRow[];
    getChildTasks(parentTaskId: string): TaskNodeRow[];
    /**
     * Transition a task's execution state with full validation.
     * Records the transition in the state_transitions table.
     * Throws if the transition is forbidden.
     */
    transitionState(taskId: string, toState: ExecutionState, triggeredBy: string, reason: string): void;
    updateConfidence(taskId: string, score: number): void;
    updateRiskScore(taskId: string, score: number): void;
    updateValidationState(taskId: string, state: ValidationState): void;
    updateVerificationState(taskId: string, state: VerificationState): void;
    incrementRetryCount(taskId: string): number;
    setBlockingConditions(taskId: string, conditions: string[]): void;
    setTargetFiles(taskId: string, files: string[]): void;
    addDependency(taskId: string, dependsOnId: string, type: DependencyType): string;
    resolveDependency(dependencyId: string): void;
    getDependencies(taskId: string): TaskDependencyRow[];
    getUnresolvedDependencies(taskId: string): TaskDependencyRow[];
    getDependents(taskId: string): TaskDependencyRow[];
    /**
     * Check if a task is ready — all HARD dependencies resolved.
     */
    isReady(taskId: string): boolean;
    /**
     * Get all task nodes that have overlapping target files with the given files.
     * Used for executor file conflict detection.
     */
    getTasksWithFileOverlap(sessionId: string, files: string[], excludeTaskId?: string): TaskNodeRow[];
    /**
     * Get downstream tasks (transitive dependents) of a failed task.
     * Used by recovery engine to block downstream work.
     */
    getDownstreamTasks(taskId: string): TaskNodeRow[];
    getTaskCounts(sessionId: string): Record<ExecutionState | 'TOTAL', number>;
}
//# sourceMappingURL=task-repo.d.ts.map