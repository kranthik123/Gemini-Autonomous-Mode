/**
 * AUTONOMOUS MODE — Error Handler
 *
 * Central error management: classify → log → audit → retry/escalate.
 * Integrates with the backoff utility and logger.
 */

import {
  ClassifiedError,
  classifyError,
  getCategoryName,
  getSeverityName,
} from './classification';
import { ExponentialBackoff } from '../utils/backoff';
import { log } from '../utils/logger';

// ──────────────────────────────────────────
// Error Handler Class
// ──────────────────────────────────────────

export class ErrorHandler {
  private backoff: ExponentialBackoff;
  private pendingErrors: ClassifiedError[] = [];

  constructor(config: { maxRetries?: number } = {}) {
    this.backoff = new ExponentialBackoff({
      maxRetries: config.maxRetries ?? 3,
    });
  }

  /**
   * Handle an error through the full lifecycle:
   * classify → log → audit → retry (if recoverable) → escalate (if not).
   */
  handle(
    error: Error,
    context?: {
      sessionId?: string;
      taskId?: string;
      operation?: string;
      retryCount?: number;
      maxRetries?: number;
    }
  ): ClassifiedError {
    const classified = classifyError(error, {
      sessionId: context?.sessionId,
      taskId: context?.taskId,
      retryCount: context?.retryCount ?? 0,
      maxRetries: context?.maxRetries ?? 3,
    });

    // Log the error with appropriate level
    this.logError(classified, context?.operation);

    // Track pending errors
    this.pendingErrors.push(classified);

    return classified;
  }

  /**
   * Check if an error should be retried based on classification.
   */
  shouldRetry(classified: ClassifiedError): boolean {
    return classified.recoverable && classified.retryCount < classified.maxRetries;
  }

  /**
   * Get the delay before the next retry attempt.
   */
  getRetryDelay(classified: ClassifiedError): number {
    return this.backoff.getNextDelay(classified.retryCount);
  }

  /**
   * Execute a function with automatic error handling and retry.
   */
  async executeWithRetry<T>(
    fn: () => Promise<T>,
    context?: {
      sessionId?: string;
      taskId?: string;
      operation?: string;
    }
  ): Promise<T> {
    return this.backoff.execute(fn, {
      onRetry: (attempt, error) => {
        this.handle(error, {
          ...context,
          retryCount: attempt,
        });
      },
    });
  }

  /**
   * Get all pending (unresolved) errors.
   */
  getPendingErrors(): ClassifiedError[] {
    return [...this.pendingErrors];
  }

  /**
   * Clear pending errors.
   */
  clearPendingErrors(): void {
    this.pendingErrors = [];
  }

  /**
   * Get the count of errors by category.
   */
  getErrorCounts(): Record<string, number> {
    const counts: Record<string, number> = {};
    for (const error of this.pendingErrors) {
      counts[error.category] = (counts[error.category] ?? 0) + 1;
    }
    return counts;
  }

  // ──────────────────────────────────────────
  // Private Methods
  // ──────────────────────────────────────────

  private logError(classified: ClassifiedError, operation?: string): void {
    const meta = {
      category: classified.category,
      categoryName: getCategoryName(classified.category),
      severity: getSeverityName(classified.severity),
      sessionId: classified.sessionId,
      taskId: classified.taskId,
      recoverable: classified.recoverable,
      retryCount: classified.retryCount,
      maxRetries: classified.maxRetries,
      operation,
    };

    switch (classified.severity) {
      case 'debug':
        log.orchestrator.debug(classified.message, meta);
        break;
      case 'info':
        log.orchestrator.info(classified.message, meta);
        break;
      case 'warn':
        log.orchestrator.warn(classified.message, meta);
        break;
      case 'error':
        log.orchestrator.error(classified.message, meta);
        break;
      case 'fatal':
        log.orchestrator.fatal(classified.message, { ...meta, stack: classified.stack });
        break;
    }
  }
}

// ──────────────────────────────────────────
// Re-exports
// ──────────────────────────────────────────

export { classifyError, getCategoryName, getSeverityName } from './classification';
export type { ClassifiedError, ErrorSeverity, ErrorCategory } from './classification';
