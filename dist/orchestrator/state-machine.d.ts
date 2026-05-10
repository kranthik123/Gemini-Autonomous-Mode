/**
 * AUTONOMOUS MODE — Task State Machine
 *
 * Implements the 13-state execution state machine with:
 * - 31 permitted transitions (defined in schema.ts)
 * - 5 forbidden transitions (enforced here)
 * - Atomic transition logging
 * - Transition event emission for the orchestrator
 */
export declare enum TaskState {
    UNDISCOVERED = "UNDISCOVERED",
    DISCOVERED = "DISCOVERED",
    ANALYZING = "ANALYZING",
    PLANNED = "PLANNED",
    READY = "READY",
    EXECUTING = "EXECUTING",
    BLOCKED = "BLOCKED",
    VALIDATING = "VALIDATING",
    FAILED = "FAILED",
    REPAIRING = "REPAIRING",
    VERIFYING = "VERIFYING",
    VERIFIED = "VERIFIED",
    COMPLETE = "COMPLETE",
    REOPENED = "REOPENED",
    WAIVED = "WAIVED"
}
/**
 * Execution phases as described in the spec.
 * Maps to groups of states.
 */
export declare enum ExecutionPhase {
    PHASE_1_INITIALIZATION = "INITIALIZATION",
    PHASE_2_DECOMPOSITION = "DECOMPOSITION",
    PHASE_3_EXECUTION = "EXECUTION",
    PHASE_4_VALIDATION = "VALIDATION",
    PHASE_5_VERIFICATION = "VERIFICATION",
    PHASE_6_CONVERGENCE = "CONVERGENCE"
}
/**
 * Map each task state to its execution phase.
 */
export declare const STATE_TO_PHASE: Record<TaskState, ExecutionPhase>;
export interface TransitionResult {
    valid: boolean;
    error?: string;
}
/**
 * Validate a state transition before attempting it.
 * Returns whether the transition is valid and an error message if not.
 */
export declare function validateTransition(fromState: string, toState: string): TransitionResult;
/**
 * Determine the next logical state for a task based on conditions.
 * Used by the scheduler to advance tasks through the pipeline.
 */
export declare function getNextState(currentState: string, conditions: {
    dependenciesResolved?: boolean;
    executionSucceeded?: boolean;
    validationPassed?: boolean;
    verificationPassed?: boolean;
    retryAvailable?: boolean;
    repairPlanAvailable?: boolean;
}): string | null;
/**
 * Get short display abbreviation for a task state.
 * Used in the terminal tree display.
 */
export declare function stateAbbreviation(state: string): string;
/**
 * State display colors for terminal output.
 */
export declare function stateColor(state: string): string;
export declare const RESET_COLOR = "\u001B[0m";
//# sourceMappingURL=state-machine.d.ts.map