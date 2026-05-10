/**
 * AUTONOMOUS MODE — Convergence Determination
 *
 * Determines session convergence verdict based on metrics and trends.
 */
import { MetricsSnapshot, MetricsRow } from '../db/repositories/metrics-repo';
import { AutonomousConfig } from '../config/defaults';
export type ConvergenceVerdict = 'COMPLETE' | 'STABLE' | 'CONVERGING' | 'DIVERGING';
export interface ConvergenceResult {
    verdict: ConvergenceVerdict;
    reasons: string[];
    metricsBelowThreshold: string[];
}
export declare function determineConvergence(latest: MetricsSnapshot, history: MetricsRow[], config: AutonomousConfig): ConvergenceResult;
//# sourceMappingURL=convergence.d.ts.map