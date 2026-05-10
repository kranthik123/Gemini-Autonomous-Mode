"use strict";
/**
 * AUTONOMOUS MODE — Safety Guards
 *
 * Destructive operation detection, sandbox enforcement,
 * file modification limits, and budget tracking.
 */
Object.defineProperty(exports, "__esModule", { value: true });
exports.RateLimitHandler = exports.BudgetTracker = exports.FileModificationTracker = void 0;
exports.isDestructiveOperation = isDestructiveOperation;
exports.isWithinSandbox = isWithinSandbox;
/**
 * Check if a tool call contains a destructive operation.
 */
function isDestructiveOperation(toolInput, patterns) {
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
function isWithinSandbox(filePath, allowedPaths) {
    if (allowedPaths.length === 0)
        return true; // No sandbox = all allowed
    return allowedPaths.some(allowed => filePath.startsWith(allowed));
}
/**
 * Track file modifications per executor cycle.
 */
class FileModificationTracker {
    counts = new Map(); // executorId → count
    increment(executorId) {
        const current = this.counts.get(executorId) ?? 0;
        this.counts.set(executorId, current + 1);
        return current + 1;
    }
    isAtLimit(executorId, limit) {
        return (this.counts.get(executorId) ?? 0) >= limit;
    }
    reset(executorId) {
        this.counts.set(executorId, 0);
    }
}
exports.FileModificationTracker = FileModificationTracker;
/**
 * Budget tracker for token usage and cost estimation.
 */
class BudgetTracker {
    config;
    totalTokens = 0;
    totalCostUsd = 0;
    constructor(config) {
        this.config = config;
    }
    addTokens(count) {
        this.totalTokens += count;
        this.totalCostUsd = (this.totalTokens / 1000) * this.config.cost_estimation.rate_per_1k_tokens_usd;
    }
    getTokens() { return this.totalTokens; }
    getCostUsd() { return this.totalCostUsd; }
    isOverBudget() {
        return {
            tokens: this.totalTokens > this.config.escalation.token_budget_total,
            cost: this.totalCostUsd > this.config.escalation.cost_budget_usd,
        };
    }
}
exports.BudgetTracker = BudgetTracker;
/**
 * Rate limit handler with exponential backoff.
 */
class RateLimitHandler {
    config;
    backoffMs;
    consecutiveRateLimits = 0;
    constructor(config) {
        this.config = config;
        this.backoffMs = config.execution.backoff_initial_ms;
    }
    /**
     * Calculate the next backoff delay.
     */
    getBackoffMs() {
        return Math.min(this.backoffMs * Math.pow(this.config.execution.backoff_multiplier, this.consecutiveRateLimits), this.config.execution.backoff_max_ms);
    }
    recordRateLimit() {
        this.consecutiveRateLimits++;
    }
    resetRateLimit() {
        this.consecutiveRateLimits = 0;
        this.backoffMs = this.config.execution.backoff_initial_ms;
    }
    async waitForBackoff() {
        const delay = this.getBackoffMs();
        await new Promise(resolve => setTimeout(resolve, delay));
    }
}
exports.RateLimitHandler = RateLimitHandler;
//# sourceMappingURL=guards.js.map