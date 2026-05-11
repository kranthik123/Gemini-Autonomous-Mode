/**
 * AUTONOMOUS MODE — Core Domain Types
 *
 * Re-exports types from contracts and defaults, plus additional
 * domain types for the error handling and utility layers.
 */

// Re-export agent contracts
export {
  AgentRole,
  TaskSummary,
  EvidenceSummary,
  PlannerInput,
  PlannerOutput,
  ExecutorInput,
  ExecutorOutput,
  ValidatorInput,
  ValidatorOutput,
  VerifierInput,
  VerifierOutput,
  RecoveryInput,
  RecoveryOutput,
  ConvergenceInput,
  ConvergenceOutput,
} from '../agents/contracts';

// Re-export configuration types
export { AutonomousConfig } from '../config/defaults';

// Re-export state machine types
export {
  TaskState,
  ExecutionPhase,
  TransitionResult,
} from '../orchestrator/state-machine';

// ──────────────────────────────────────────
// Error Classification Types
// ──────────────────────────────────────────

export type ErrorSeverity = 'debug' | 'info' | 'warn' | 'error' | 'fatal';

export type ErrorCategory =
  | 'NETWORK'
  | 'VALIDATION'
  | 'DATABASE'
  | 'AGENT_TIMEOUT'
  | 'RATE_LIMIT'
  | 'SAFETY_BLOCK'
  | 'ESCALATION'
  | 'SYSTEM'
  | 'AGENT'
  | 'CONFIG'
  | 'FILE_IO';

export interface ClassifiedError {
  severity: ErrorSeverity;
  category: ErrorCategory;
  message: string;
  stack?: string;
  recoverable: boolean;
  retryAfterMs: number;
  retryCount: number;
  maxRetries: number;
  timestamp: number;
  sessionId?: string;
  taskId?: string;
  context?: Record<string, unknown>;
}

// ──────────────────────────────────────────
// Evidence & Audit Types
// ──────────────────────────────────────────

export interface EvidenceLink {
  evidenceId: string;
  hashSha256: string;
  parentEvidenceId: string | null;
}

export interface AuditEntry {
  sessionId: string;
  eventType: string;
  eventData: string;
  hashSha256: string;
  prevHashSha256: string | null;
  createdAt: number;
}

// ──────────────────────────────────────────
// Session Context
// ──────────────────────────────────────────

export interface SessionSummary {
  sessionId: string;
  status: string;
  taskCount: number;
  completedCount: number;
  failedCount: number;
  durationMs: number;
  convergenceState: string;
  createdAt: string;
  updatedAt: string;
}
