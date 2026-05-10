/**
 * AUTONOMOUS MODE — Safety Guards
 *
 * Destructive operation detection, sandbox enforcement,
 * file modification limits, and budget tracking.
 */

import { AutonomousConfig } from '../config/defaults';

/**
 * Check if a tool call contains a destructive operation.
 */
export function isDestructiveOperation(
  toolInput: string,
  patterns: string[]
): { destructive: boolean; matchedPattern?: string } {
  const lower = toolInput.toLowerCase();
  for (const pattern of patterns) {
    if (lower.includes(pattern.toLowerCase())) {
      return { destructive: true, matchedPattern: pattern };
    }
  }
  return { destructive: false };
}

/**
 * Check if a file path is within the sandbox allowed paths.
 */
export function isWithinSandbox(
  filePath: string,
  allowedPaths: string[]
): boolean {
  if (allowedPaths.length === 0) return true; // No sandbox = all allowed
  return allowedPaths.some(allowed => filePath.startsWith(allowed));
}

/**
 * Track file modifications per executor cycle.
 */
export class FileModificationTracker {
  private counts: Map<string, number> = new Map(); // executorId → count

  increment(executorId: string): number {
    const current = this.counts.get(executorId) ?? 0;
    this.counts.set(executorId, current + 1);
    return current + 1;
  }

  isAtLimit(executorId: string, limit: number): boolean {
    return (this.counts.get(executorId) ?? 0) >= limit;
  }

  reset(executorId: string): void {
    this.counts.set(executorId, 0);
  }
}

/**
 * Budget tracker for token usage and cost estimation.
 */
export class BudgetTracker {
  private totalTokens: number = 0;
  private totalCostUsd: number = 0;

  constructor(private config: AutonomousConfig) {}

  addTokens(count: number): void {
    this.totalTokens += count;
    this.totalCostUsd = (this.totalTokens / 1000) * this.config.cost_estimation.rate_per_1k_tokens_usd;
  }

  getTokens(): number { return this.totalTokens; }
  getCostUsd(): number { return this.totalCostUsd; }

  isOverBudget(): { tokens: boolean; cost: boolean } {
    return {
      tokens: this.totalTokens > this.config.escalation.token_budget_total,
      cost: this.totalCostUsd > this.config.escalation.cost_budget_usd,
    };
  }
}

/**
 * Rate limit handler with exponential backoff.
 */
export class RateLimitHandler {
  private backoffMs: number;
  private consecutiveRateLimits: number = 0;

  constructor(private config: AutonomousConfig) {
    this.backoffMs = config.execution.backoff_initial_ms;
  }

  /**
   * Calculate the next backoff delay.
   */
  getBackoffMs(): number {
    return Math.min(
      this.backoffMs * Math.pow(this.config.execution.backoff_multiplier, this.consecutiveRateLimits),
      this.config.execution.backoff_max_ms
    );
  }

  recordRateLimit(): void {
    this.consecutiveRateLimits++;
  }

  resetRateLimit(): void {
    this.consecutiveRateLimits = 0;
    this.backoffMs = this.config.execution.backoff_initial_ms;
  }

  async waitForBackoff(): Promise<void> {
    const delay = this.getBackoffMs();
    await new Promise(resolve => setTimeout(resolve, delay));
  }
}
