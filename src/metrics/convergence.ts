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

export function determineConvergence(
  latest: MetricsSnapshot,
  history: MetricsRow[],
  config: AutonomousConfig
): ConvergenceResult {
  const reasons: string[] = [];
  const below: string[] = [];

  // COMPLETE: All 10 metrics at 100%
  const allComplete = Object.values(latest).every(v => v >= 100);
  if (allComplete) {
    return { verdict: 'COMPLETE', reasons: ['All 10 metrics at 100%'], metricsBelowThreshold: [] };
  }

  // Check each metric against threshold
  const threshold = config.convergence.convergence_confidence_threshold * 100;
  const entries = Object.entries(latest) as Array<[string, number]>;
  for (const [name, value] of entries) {
    if (value < threshold) {
      below.push(`${name}: ${value.toFixed(1)}% < ${threshold}%`);
    }
  }

  // STABLE: All above threshold + consistent verifier passes
  if (below.length === 0) {
    reasons.push('All metrics above threshold');
    return { verdict: 'STABLE', reasons, metricsBelowThreshold: below };
  }

  // Trend analysis (need at least 2 snapshots)
  if (history.length >= 2) {
    const prev = history[history.length - 2];
    const curr = history[history.length - 1];

    const improving = [
      curr.execution_pct >= prev.execution_pct,
      curr.validation_pct >= prev.validation_pct,
      curr.verification_pct >= prev.verification_pct,
      curr.confidence_weighted_pct >= prev.confidence_weighted_pct,
    ];

    const improvingCount = improving.filter(Boolean).length;

    if (improvingCount >= 3) {
      reasons.push(`${improvingCount}/4 key metrics improving`);
      return { verdict: 'CONVERGING', reasons, metricsBelowThreshold: below };
    }

    // DIVERGING: metrics declining
    const declining = improving.filter(b => !b).length;
    if (declining >= 3) {
      reasons.push(`${declining}/4 key metrics declining`);
      return { verdict: 'DIVERGING', reasons, metricsBelowThreshold: below };
    }
  }

  // Default: CONVERGING (insufficient data to determine otherwise)
  reasons.push('Insufficient trend data, assuming convergence');
  return { verdict: 'CONVERGING', reasons, metricsBelowThreshold: below };
}
