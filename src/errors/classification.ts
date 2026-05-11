/**
 * AUTONOMOUS MODE — Error Classification
 *
 * Taxonomy of all possible errors with pattern-based classification.
 * Maps error messages to categories, severities, and retry behavior.
 */

// ──────────────────────────────────────────
// Types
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
// Classifiers
// ──────────────────────────────────────────

interface ErrorClassifier {
  pattern: RegExp;
  category: ErrorCategory;
  severity: ErrorSeverity;
  recoverable: boolean;
  retryAfterMs: number;
}

const CLASSIFIERS: ErrorClassifier[] = [
  // Network errors
  {
    pattern: /ECONNREFUSED|ENOTFOUND|ETIMEDOUT|NetworkError|fetch.*failed/i,
    category: 'NETWORK',
    severity: 'error',
    recoverable: true,
    retryAfterMs: 5000,
  },
  // Rate limiting
  {
    pattern: /429|rate.?limit|Too Many Requests/i,
    category: 'RATE_LIMIT',
    severity: 'warn',
    recoverable: true,
    retryAfterMs: 60000,
  },
  // Database errors
  {
    pattern: /SQLITE.*error|better-sqlite3|database.*locked/i,
    category: 'DATABASE',
    severity: 'error',
    recoverable: true,
    retryAfterMs: 1000,
  },
  // Timeout errors
  {
    pattern: /timeout|TimeoutError|Operation timed out/i,
    category: 'AGENT_TIMEOUT',
    severity: 'error',
    recoverable: true,
    retryAfterMs: 3000,
  },
  // Validation errors
  {
    pattern: /validation.*failed|invalid.*json|parse.*error|JSON\.parse/i,
    category: 'VALIDATION',
    severity: 'info',
    recoverable: true,
    retryAfterMs: 1000,
  },
  // Safety block errors
  {
    pattern: /SAFETY_BLOCKED|sandbox.*denied|blocked.*pattern|destructive/i,
    category: 'SAFETY_BLOCK',
    severity: 'warn',
    recoverable: false,
    retryAfterMs: 0,
  },
  // Escalation errors
  {
    pattern: /ESCALATED|escalation|human.*approval/i,
    category: 'ESCALATION',
    severity: 'error',
    recoverable: false,
    retryAfterMs: 0,
  },
  // File I/O errors
  {
    pattern: /ENOENT|EACCES|EISDIR|file.*not found|permission denied/i,
    category: 'FILE_IO',
    severity: 'error',
    recoverable: true,
    retryAfterMs: 2000,
  },
  // Config errors
  {
    pattern: /config.*error|missing.*config|undefined.*config/i,
    category: 'CONFIG',
    severity: 'fatal',
    recoverable: false,
    retryAfterMs: 0,
  },
  // Agent errors (Gemini API errors)
  {
    pattern: /GeminiError|APIError|invalid.*api.?key|quota exceeded/i,
    category: 'AGENT',
    severity: 'error',
    recoverable: true,
    retryAfterMs: 10000,
  },
  // System errors (catch-all — must be last)
  {
    pattern: /.*/,
    category: 'SYSTEM',
    severity: 'fatal',
    recoverable: false,
    retryAfterMs: 0,
  },
];

// ──────────────────────────────────────────
// Classify Function
// ──────────────────────────────────────────

/**
 * Classify an error by matching its message against known patterns.
 */
export function classifyError(
  error: Error,
  context?: {
    sessionId?: string;
    taskId?: string;
    retryCount?: number;
    maxRetries?: number;
  }
): ClassifiedError {
  const msg = error.message || String(error);
  const stack = error.stack || '';

  // Find the first matching classifier
  let matched = CLASSIFIERS[CLASSIFIERS.length - 1]; // Default to SYSTEM
  for (const classifier of CLASSIFIERS) {
    if (classifier.pattern.test(msg)) {
      matched = classifier;
      break;
    }
  }

  return {
    severity: matched.severity,
    category: matched.category,
    message: msg,
    stack,
    recoverable: matched.recoverable,
    retryAfterMs: matched.retryAfterMs,
    retryCount: context?.retryCount ?? 0,
    maxRetries: context?.maxRetries ?? 3,
    timestamp: Date.now(),
    sessionId: context?.sessionId,
    taskId: context?.taskId,
    context: context as Record<string, unknown>,
  };
}

// ──────────────────────────────────────────
// Helper Functions
// ──────────────────────────────────────────

/**
 * Get a human-readable name for an error category.
 */
export function getCategoryName(category: ErrorCategory): string {
  const names: Record<ErrorCategory, string> = {
    NETWORK: 'Network Error',
    VALIDATION: 'Validation Error',
    DATABASE: 'Database Error',
    AGENT_TIMEOUT: 'Timeout Error',
    RATE_LIMIT: 'Rate Limit',
    SAFETY_BLOCK: 'Safety Block',
    ESCALATION: 'Escalation Required',
    SYSTEM: 'System Error',
    AGENT: 'Agent Error',
    CONFIG: 'Configuration Error',
    FILE_IO: 'File I/O Error',
  };
  return names[category];
}

/**
 * Get a human-readable name for an error severity.
 */
export function getSeverityName(severity: ErrorSeverity): string {
  const names: Record<ErrorSeverity, string> = {
    debug: 'DEBUG',
    info: 'INFO',
    warn: 'WARNING',
    error: 'ERROR',
    fatal: 'FATAL',
  };
  return names[severity];
}
