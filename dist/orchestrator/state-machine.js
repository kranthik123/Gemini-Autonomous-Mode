"use strict";
/**
 * AUTONOMOUS MODE — Task State Machine
 *
 * Implements the 13-state execution state machine with:
 * - 31 permitted transitions (defined in schema.ts)
 * - 5 forbidden transitions (enforced here)
 * - Atomic transition logging
 * - Transition event emission for the orchestrator
 */
Object.defineProperty(exports, "__esModule", { value: true });
exports.RESET_COLOR = exports.STATE_TO_PHASE = exports.ExecutionPhase = exports.TaskState = void 0;
exports.validateTransition = validateTransition;
exports.getNextState = getNextState;
exports.stateAbbreviation = stateAbbreviation;
exports.stateColor = stateColor;
const schema_1 = require("../db/schema");
// ──────────────────────────────────────────
// State Definitions
// ──────────────────────────────────────────
var TaskState;
(function (TaskState) {
    TaskState["UNDISCOVERED"] = "UNDISCOVERED";
    TaskState["DISCOVERED"] = "DISCOVERED";
    TaskState["ANALYZING"] = "ANALYZING";
    TaskState["PLANNED"] = "PLANNED";
    TaskState["READY"] = "READY";
    TaskState["EXECUTING"] = "EXECUTING";
    TaskState["BLOCKED"] = "BLOCKED";
    TaskState["VALIDATING"] = "VALIDATING";
    TaskState["FAILED"] = "FAILED";
    TaskState["REPAIRING"] = "REPAIRING";
    TaskState["VERIFYING"] = "VERIFYING";
    TaskState["VERIFIED"] = "VERIFIED";
    TaskState["COMPLETE"] = "COMPLETE";
    TaskState["REOPENED"] = "REOPENED";
    TaskState["WAIVED"] = "WAIVED";
})(TaskState || (exports.TaskState = TaskState = {}));
/**
 * Execution phases as described in the spec.
 * Maps to groups of states.
 */
var ExecutionPhase;
(function (ExecutionPhase) {
    ExecutionPhase["PHASE_1_INITIALIZATION"] = "INITIALIZATION";
    ExecutionPhase["PHASE_2_DECOMPOSITION"] = "DECOMPOSITION";
    ExecutionPhase["PHASE_3_EXECUTION"] = "EXECUTION";
    ExecutionPhase["PHASE_4_VALIDATION"] = "VALIDATION";
    ExecutionPhase["PHASE_5_VERIFICATION"] = "VERIFICATION";
    ExecutionPhase["PHASE_6_CONVERGENCE"] = "CONVERGENCE";
})(ExecutionPhase || (exports.ExecutionPhase = ExecutionPhase = {}));
/**
 * Map each task state to its execution phase.
 */
exports.STATE_TO_PHASE = {
    [TaskState.UNDISCOVERED]: ExecutionPhase.PHASE_2_DECOMPOSITION,
    [TaskState.DISCOVERED]: ExecutionPhase.PHASE_2_DECOMPOSITION,
    [TaskState.ANALYZING]: ExecutionPhase.PHASE_2_DECOMPOSITION,
    [TaskState.PLANNED]: ExecutionPhase.PHASE_2_DECOMPOSITION,
    [TaskState.READY]: ExecutionPhase.PHASE_3_EXECUTION,
    [TaskState.EXECUTING]: ExecutionPhase.PHASE_3_EXECUTION,
    [TaskState.BLOCKED]: ExecutionPhase.PHASE_3_EXECUTION,
    [TaskState.VALIDATING]: ExecutionPhase.PHASE_4_VALIDATION,
    [TaskState.FAILED]: ExecutionPhase.PHASE_3_EXECUTION,
    [TaskState.REPAIRING]: ExecutionPhase.PHASE_3_EXECUTION,
    [TaskState.VERIFYING]: ExecutionPhase.PHASE_5_VERIFICATION,
    [TaskState.VERIFIED]: ExecutionPhase.PHASE_5_VERIFICATION,
    [TaskState.COMPLETE]: ExecutionPhase.PHASE_6_CONVERGENCE,
    [TaskState.REOPENED]: ExecutionPhase.PHASE_3_EXECUTION,
    [TaskState.WAIVED]: ExecutionPhase.PHASE_6_CONVERGENCE,
};
/**
 * Validate a state transition before attempting it.
 * Returns whether the transition is valid and an error message if not.
 */
function validateTransition(fromState, toState) {
    // Check explicit forbidden transitions
    for (const [forbiddenFrom, forbiddenTo] of schema_1.FORBIDDEN_TRANSITIONS) {
        if (fromState === forbiddenFrom && toState === forbiddenTo) {
            return {
                valid: false,
                error: `FORBIDDEN: ${fromState} → ${toState}. This transition is explicitly prohibited.`,
            };
        }
    }
    // The COMPLETE state can ONLY be reached from VERIFIED
    if (toState === 'COMPLETE' && fromState !== 'VERIFIED') {
        return {
            valid: false,
            error: `FORBIDDEN: ${fromState} → COMPLETE. Only VERIFIED → COMPLETE is allowed. A task cannot be completed without passing verification.`,
        };
    }
    // Check permitted transitions
    const allowed = schema_1.PERMITTED_TRANSITIONS.get(fromState);
    if (!allowed) {
        return {
            valid: false,
            error: `INVALID: No transitions defined from state '${fromState}'.`,
        };
    }
    if (!allowed.includes(toState)) {
        return {
            valid: false,
            error: `INVALID: ${fromState} → ${toState}. Permitted transitions from ${fromState}: [${allowed.join(', ')}]`,
        };
    }
    return { valid: true };
}
/**
 * Determine the next logical state for a task based on conditions.
 * Used by the scheduler to advance tasks through the pipeline.
 */
function getNextState(currentState, conditions) {
    const { dependenciesResolved = false, executionSucceeded = false, validationPassed = false, verificationPassed = false, retryAvailable = true, repairPlanAvailable = false, } = conditions;
    switch (currentState) {
        case TaskState.UNDISCOVERED:
            return TaskState.DISCOVERED;
        case TaskState.DISCOVERED:
            return TaskState.ANALYZING;
        case TaskState.ANALYZING:
            return TaskState.PLANNED;
        case TaskState.PLANNED:
            return dependenciesResolved ? TaskState.READY : TaskState.BLOCKED;
        case TaskState.READY:
            return TaskState.EXECUTING;
        case TaskState.EXECUTING:
            return executionSucceeded ? TaskState.VALIDATING : TaskState.FAILED;
        case TaskState.BLOCKED:
            return dependenciesResolved ? TaskState.READY : null;
        case TaskState.VALIDATING:
            return validationPassed ? TaskState.VERIFYING : TaskState.FAILED;
        case TaskState.VERIFYING:
            if (verificationPassed)
                return TaskState.VERIFIED;
            return TaskState.FAILED;
        case TaskState.VERIFIED:
            return TaskState.COMPLETE;
        case TaskState.FAILED:
            if (repairPlanAvailable && retryAvailable)
                return TaskState.REPAIRING;
            return TaskState.BLOCKED;
        case TaskState.REPAIRING:
            return TaskState.EXECUTING;
        case TaskState.COMPLETE:
            return null; // Terminal state (can be REOPENED manually)
        case TaskState.REOPENED:
            return TaskState.READY;
        default:
            return null;
    }
}
/**
 * Get short display abbreviation for a task state.
 * Used in the terminal tree display.
 */
function stateAbbreviation(state) {
    const abbrevs = {
        UNDISCOVERED: 'UND',
        DISCOVERED: 'DIS',
        ANALYZING: 'ANL',
        PLANNED: 'PLN',
        READY: 'RDY',
        EXECUTING: 'EXE',
        BLOCKED: 'BLK',
        VALIDATING: 'VAL',
        FAILED: 'FAL',
        REPAIRING: 'REP',
        VERIFYING: 'VFY',
        VERIFIED: 'VFD',
        COMPLETE: 'CMP',
        REOPENED: 'ROP',
        WAIVED: 'WVD',
    };
    return abbrevs[state] ?? '???';
}
/**
 * State display colors for terminal output.
 */
function stateColor(state) {
    const colors = {
        UNDISCOVERED: '\x1b[90m', // gray
        DISCOVERED: '\x1b[36m', // cyan
        ANALYZING: '\x1b[36m', // cyan
        PLANNED: '\x1b[34m', // blue
        READY: '\x1b[33m', // yellow
        EXECUTING: '\x1b[33m', // yellow
        BLOCKED: '\x1b[31m', // red
        VALIDATING: '\x1b[35m', // magenta
        FAILED: '\x1b[91m', // bright red
        REPAIRING: '\x1b[93m', // bright yellow
        VERIFYING: '\x1b[35m', // magenta
        VERIFIED: '\x1b[32m', // green
        COMPLETE: '\x1b[92m', // bright green
        REOPENED: '\x1b[33m', // yellow
        WAIVED: '\x1b[90m', // gray
    };
    return colors[state] ?? '\x1b[0m';
}
exports.RESET_COLOR = '\x1b[0m';
//# sourceMappingURL=state-machine.js.map