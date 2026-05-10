/**
 * AUTONOMOUS MODE — Metrics Calculator
 *
 * Computes all 10 completion metrics from the task graph and evidence.
 */
import { TaskRepository } from '../db/repositories/task-repo';
import { ValidationRepository } from '../db/repositories/validation-repo';
import { MetricsSnapshot } from '../db/repositories/metrics-repo';
import { AutonomousConfig } from '../config/defaults';
export declare class MetricsCalculator {
    private taskRepo;
    private validationRepo;
    private config;
    constructor(taskRepo: TaskRepository, validationRepo: ValidationRepository, config: AutonomousConfig);
    /**
     * Calculate all 10 completion metrics for a session.
     */
    calculate(sessionId: string): MetricsSnapshot;
    private calcDependencyPct;
    private calcConfidenceWeightedPct;
    private calcRiskAdjustedPct;
    private calcConvergenceStabilityPct;
    private calcRequirementCoveragePct;
    private calcEdgeCaseCoveragePct;
    private calcRecoveryReadinessPct;
    private emptySnapshot;
}
//# sourceMappingURL=calculator.d.ts.map