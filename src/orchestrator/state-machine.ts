/**
 * AUTONOMOUS MODE — Task State Machine
 *
 * Implements the 13-state execution state machine with:
 * - 31 permitted transitions (defined in schema.ts)
 * - 5 forbidden transitions (enforced here)
 * - Atomic transition logging
 * - Transition event emission for the orchestrator
 */

import { PERMITTED_TRANSITIONS, FORBIDDEN_TRANSITIONS } from '../db/schema';

// ──────────────────────────────────────────
// State Definitions
// ──────────────────────────────────────────

export enum TaskState {
  UNDISCOVERED = 'UNDISCOVERED',
  DISCOVERED = 'DISCOVERED',
  ANALYZING = 'ANALYZING',
  PLANNED = 'PLANNED',
  READY = 'READY',
  EXECUTING = 'EXECUTING',
  BLOCKED = 'BLOCKED',
  VALIDATING = 'VALIDATING',
  FAILED = 'FAILED',
  REPAIRING = 'REPAIRING',
  VERIFYING = 'VERIFYING',
  VERIFIED = 'VERIFIED',
  COMPLETE = 'COMPLETE',
  REOPENED = 'REOPENED',
  WAIVED = 'WAIVED',
}

/**
 * Execution phases as described in the spec.
 * Maps to groups of states.
 */
export enum ExecutionPhase {
  PHASE_1_INITIALIZATION = 'INITIALIZATION',
  PHASE_2_DECOMPOSITION = 'DECOMPOSITION',
  PHASE_3_EXECUTION = 'EXECUTION',
  PHASE_4_VALIDATION = 'VALIDATION',
  PHASE_5_VERIFICATION = 'VERIFICATION',
  PHASE_6_CONVERGENCE = 'CONVERGENCE',
}

/**
 * Map each task state to its execution phase.
 */
export const STATE_TO_PHASE: Record<TaskState, ExecutionPhase> = {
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

// ──────────────────────────────────────────
// Transition Validation
// ──────────────────────────────────────────

export interface TransitionResult {
  valid: boolean;
  error?: string;
}

/**
 * Validate a state transition before attempting it.
 * Returns whether the transition is valid and an error message if not.
 */
export function validateTransition(
  fromState: string,
  toState: string
): TransitionResult {
  // Check explicit forbidden transitions
  for (const [forbiddenFrom, forbiddenTo] of FORBIDDEN_TRANSITIONS) {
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
  const allowed = PERMITTED_TRANSITIONS.get(fromState);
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
export function getNextState(
  currentState: string,
  conditions: {
    dependenciesResolved?: boolean;
    executionSucceeded?: boolean;
    validationPassed?: boolean;
    verificationPassed?: boolean;
    retryAvailable?: boolean;
    repairPlanAvailable?: boolean;
  }
): string | null {
  const {
    dependenciesResolved = false,
    executionSucceeded = false,
    validationPassed = false,
    verificationPassed = false,
    retryAvailable = true,
    repairPlanAvailable = false,
  } = conditions;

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
      if (verificationPassed) return TaskState.VERIFIED;
      return TaskState.FAILED;

    case TaskState.VERIFIED:
      return TaskState.COMPLETE;

    case TaskState.FAILED:
      if (repairPlanAvailable && retryAvailable) return TaskState.REPAIRING;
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
export function stateAbbreviation(state: string): string {
  const abbrevs: Record<string, string> = {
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
export function stateColor(state: string): string {
  const colors: Record<string, string> = {
    UNDISCOVERED: '\x1b[90m',   // gray
    DISCOVERED: '\x1b[36m',     // cyan
    ANALYZING: '\x1b[36m',      // cyan
    PLANNED: '\x1b[34m',        // blue
    READY: '\x1b[33m',          // yellow
    EXECUTING: '\x1b[33m',      // yellow
    BLOCKED: '\x1b[31m',        // red
    VALIDATING: '\x1b[35m',     // magenta
    FAILED: '\x1b[91m',         // bright red
    REPAIRING: '\x1b[93m',      // bright yellow
    VERIFYING: '\x1b[35m',      // magenta
    VERIFIED: '\x1b[32m',       // green
    COMPLETE: '\x1b[92m',       // bright green
    REOPENED: '\x1b[33m',       // yellow
    WAIVED: '\x1b[90m',         // gray
  };
  return colors[state] ?? '\x1b[0m';
}

export const RESET_COLOR = '\x1b[0m';
