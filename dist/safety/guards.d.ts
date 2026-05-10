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
export declare function isDestructiveOperation(toolInput: string, patterns: string[]): {
    destructive: boolean;
    matchedPattern?: string;
};
/**
 * Check if a file path is within the sandbox allowed paths.
 */
export declare function isWithinSandbox(filePath: string, allowedPaths: string[]): boolean;
/**
 * Track file modifications per executor cycle.
 */
export declare class FileModificationTracker {
    private counts;
    increment(executorId: string): number;
    isAtLimit(executorId: string, limit: number): boolean;
    reset(executorId: string): void;
}
/**
 * Budget tracker for token usage and cost estimation.
 */
export declare class BudgetTracker {
    private config;
    private totalTokens;
    private totalCostUsd;
    constructor(config: AutonomousConfig);
    addTokens(count: number): void;
    getTokens(): number;
    getCostUsd(): number;
    isOverBudget(): {
        tokens: boolean;
        cost: boolean;
    };
}
/**
 * Rate limit handler with exponential backoff.
 */
export declare class RateLimitHandler {
    private config;
    private backoffMs;
    private consecutiveRateLimits;
    constructor(config: AutonomousConfig);
    /**
     * Calculate the next backoff delay.
     */
    getBackoffMs(): number;
    recordRateLimit(): void;
    resetRateLimit(): void;
    waitForBackoff(): Promise<void>;
}
//# sourceMappingURL=guards.d.ts.map