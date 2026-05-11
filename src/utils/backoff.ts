/**
 * AUTONOMOUS MODE — Exponential Backoff
 *
 * Retry utility with configurable delays, jitter, and error filtering.
 * Complements the RateLimitHandler in safety/guards.ts with a general-purpose
 * retry mechanism usable across all components.
 */

export interface BackoffConfig {
  maxRetries?: number;
  initialDelayMs?: number;
  maxDelayMs?: number;
  multiplier?: number;
  jitter?: boolean;
}

export class ExponentialBackoff {
  private readonly maxRetries: number;
  private readonly initialDelayMs: number;
  private readonly maxDelayMs: number;
  private readonly multiplier: number;
  private readonly jitter: boolean;

  constructor(config: BackoffConfig = {}) {
    this.maxRetries = config.maxRetries ?? 5;
    this.initialDelayMs = config.initialDelayMs ?? 1000;
    this.maxDelayMs = config.maxDelayMs ?? 30000;
    this.multiplier = config.multiplier ?? 2;
    this.jitter = config.jitter ?? true;
  }

  /**
   * Calculate delay for the given attempt number (0-indexed).
   * Returns -1 if no more retries available.
   */
  getNextDelay(attempt: number): number {
    if (attempt >= this.maxRetries) return -1;

    let delay = Math.min(
      this.initialDelayMs * Math.pow(this.multiplier, attempt),
      this.maxDelayMs
    );

    // Add jitter (±25%) to prevent thundering herd
    if (this.jitter) {
      const jitterFactor = 0.75 + Math.random() * 0.5;
      delay = Math.round(delay * jitterFactor);
    }

    return delay;
  }

  /**
   * Wait for the appropriate delay before the next retry.
   */
  async wait(attempt: number): Promise<void> {
    const delay = this.getNextDelay(attempt);
    if (delay === -1) return;
    await new Promise((resolve) => setTimeout(resolve, delay));
  }

  /**
   * Execute a function with automatic retry on failure.
   *
   * @param fn - The async function to execute
   * @param options.onRetry - Called before each retry
   * @param options.filter - Only retry if this returns true for the error
   */
  async execute<T>(
    fn: () => Promise<T>,
    options: {
      onRetry?: (attempt: number, error: Error) => void;
      filter?: (error: Error) => boolean;
    } = {}
  ): Promise<T> {
    let lastError: Error | null = null;

    for (let attempt = 0; attempt <= this.maxRetries; attempt++) {
      try {
        return await fn();
      } catch (error) {
        lastError = error as Error;

        // Don't retry if filter rejects this error
        if (options.filter && !options.filter(lastError)) {
          throw lastError;
        }

        // Don't retry on last attempt
        if (attempt === this.maxRetries) {
          throw lastError;
        }

        // Notify caller of retry
        if (options.onRetry) {
          options.onRetry(attempt, lastError);
        }

        // Wait before retrying
        await this.wait(attempt);
      }
    }

    // Should never reach here
    throw lastError!;
  }
}

/**
 * Default backoff instance for general use.
 */
export const backoff = new ExponentialBackoff();
