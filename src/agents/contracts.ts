/**
 * AUTONOMOUS MODE — Sub-Agent Contracts
 *
 * TypeScript interfaces for all 6 sub-agent input/output contracts.
 * Defines the structured data each agent receives and must produce.
 */

// ──────────────────────────────────────────
// Common Types
// ──────────────────────────────────────────

export type AgentRole = 'PLANNER' | 'EXECUTOR' | 'VALIDATOR' | 'VERIFIER' | 'RECOVERY_AGENT' | 'CONVERGENCE_MONITOR';

export interface TaskSummary {
  taskId: string;
  description: string;
  state: string;
  confidence: number;
  risk: number;
  parentId?: string;
  requirements: string[];
  acceptanceCriteria: string[];
  targetFiles: string[];
}

export interface EvidenceSummary {
  evidenceId: string;
  type: string;
  source: string;
  result: string;
  confidence: number;
  snippet: string; // first 500 chars of raw output
}

// ──────────────────────────────────────────
// PLANNER
// ──────────────────────────────────────────

export interface PlannerInput {
  objective: string;
  existingTaskGraph: TaskSummary[];
  constraints: string[];
  unknowns: string[];
  maxTaskDepth: number;
}

export interface PlannerOutput {
  newTasks: Array<{
    description: string;
    parentTaskId?: string;
    dependsOn?: string[];
    requirements: string[];
    acceptanceCriteria: string[];
    targetFiles: string[];
    riskScore: number;
  }>;
  ambiguities: string[];
  inferredRequirements: string[];
  executionOrder: string[];
  reasoning: string;
}

// ──────────────────────────────────────────
// EXECUTOR
// ──────────────────────────────────────────

export interface ExecutorInput {
  task: TaskSummary;
  parentContext?: string;
  dependencyOutputs: EvidenceSummary[];
  instructions: string;
  constraints: string[];
  modifiedFilesThisSession: string[];
}

export interface ExecutorOutput {
  actionsTaken: string[];
  filesModified: string[];
  claims: Array<{ claim: string; evidenceType: string; verified: boolean }>;
  newSubtasks: Array<{ description: string; reason: string }>;
  blockers: string[];
  status: 'DONE' | 'PARTIAL' | 'BLOCKED' | 'FAILED';
  failureReason?: string;
}

// ──────────────────────────────────────────
// VALIDATOR
// ──────────────────────────────────────────

export interface ValidatorInput {
  task: TaskSummary;
  evidence: EvidenceSummary[];
  validationChecklist: Array<{ layer: number; name: string; required: boolean; method: string }>;
  filesModified: string[];
  claims: Array<{ claim: string; verified: boolean }>;
}

export interface ValidatorOutput {
  layerResults: Array<{
    layer: number;
    name: string;
    verdict: 'PASS' | 'FAIL' | 'SKIPPED' | 'NOT_APPLICABLE';
    detail?: string;
    skipReason?: string;
  }>;
  overallVerdict: 'PASS' | 'PARTIAL' | 'FAIL';
  regressions: Array<{ file: string; description: string }>;
  reasoning: string;
}

// ──────────────────────────────────────────
// VERIFIER (Adversarial)
// ──────────────────────────────────────────

export interface VerifierInput {
  task: TaskSummary;
  allEvidence: EvidenceSummary[];
  allValidationResults: Array<{ layer: number; verdict: string; detail?: string }>;
  requirements: string[];
  acceptanceCriteria: string[];
  edgeCases: string[];
}

export interface VerifierOutput {
  verdict: 'PASS' | 'FAIL' | 'UNCERTAIN';
  confidenceScore: number;
  challenges: Array<{ area: string; concern: string; severity: 'HIGH' | 'MEDIUM' | 'LOW' }>;
  hiddenDefects: string[];
  missingRequirements: string[];
  reasoning: string;
}

// ──────────────────────────────────────────
// RECOVERY AGENT
// ──────────────────────────────────────────

export interface RecoveryInput {
  failedTask: TaskSummary;
  failureEvidence: EvidenceSummary[];
  retryHistory: Array<{ attempt: number; reason: string; repairPlan: string }>;
  errors: string[];
  verifierOutputs: VerifierOutput[];
}

export interface RecoveryOutput {
  hypothesis: string;
  confidence: number;
  repairPlan: {
    steps: Array<{ description: string; toolHint: string }>;
    estimatedRisk: number;
  };
  alternatives: Array<{ plan: string; tradeoffs: string }>;
  impactAssessment: {
    downstreamTasks: string[];
    riskDelta: number;
  };
  shouldEscalate: boolean;
  escalateReason?: string;
}

// ──────────────────────────────────────────
// CONVERGENCE MONITOR
// ──────────────────────────────────────────

export interface ConvergenceInput {
  taskGraph: TaskSummary[];
  metricsHistory: Array<{
    recordedAt: string;
    executionPct: number;
    validationPct: number;
    verificationPct: number;
    dependencyPct: number;
    confidenceWeightedPct: number;
    riskAdjustedPct: number;
    convergenceStabilityPct: number;
    requirementCoveragePct: number;
    edgeCaseCoveragePct: number;
    recoveryReadinessPct: number;
  }>;
  sessionDurationMinutes: number;
  recentVerifierOutputs: VerifierOutput[];
}

export interface ConvergenceOutput {
  verdict: 'CONVERGING' | 'STABLE' | 'DIVERGING' | 'COMPLETE';
  metricsSnapshot: Record<string, number>;
  risks: Array<{ risk: string; severity: 'HIGH' | 'MEDIUM' | 'LOW' }>;
  recommendation: string;
  reasoning: string;
}
