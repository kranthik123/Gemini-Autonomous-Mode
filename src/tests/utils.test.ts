/**
 * AUTONOMOUS MODE — Utility Unit Tests
 *
 * Tests for crypto, error classification, backoff, and prompt loader.
 * Uses Node.js built-in test runner (no external test framework needed).
 */

import { describe, it } from 'node:test';
import * as assert from 'node:assert/strict';
import { hashContent, hashAuditEntry, verifyAuditChain, linkEvidence } from '../utils/crypto';
import { classifyError, getCategoryName, getSeverityName } from '../errors/classification';
import { ExponentialBackoff } from '../utils/backoff';

// ──────────────────────────────────────────
// Crypto Utils
// ──────────────────────────────────────────

describe('Crypto Utils', () => {
  it('should generate consistent SHA-256 hash', () => {
    const content = 'test content';
    const hash1 = hashContent(content);
    const hash2 = hashContent(content);

    assert.equal(hash1, hash2);
    assert.equal(hash1.length, 64); // SHA-256 = 64 hex chars
    assert.match(hash1, /^[a-f0-9]{64}$/);
  });

  it('should generate different hashes for different content', () => {
    const hash1 = hashContent('content 1');
    const hash2 = hashContent('content 2');

    assert.notEqual(hash1, hash2);
  });

  it('should create chained audit entry hashes', () => {
    const hash1 = hashAuditEntry('SESSION_START', 'Started', null);
    const hash2 = hashAuditEntry('TASK_CREATED', 'New task', hash1);

    assert.equal(hash1.length, 64);
    assert.equal(hash2.length, 64);
    assert.notEqual(hash1, hash2);
  });

  it('should verify a valid audit chain', () => {
    const entry1Hash = hashAuditEntry('EVENT_1', 'data1', null);
    const entry2Hash = hashAuditEntry('EVENT_2', 'data2', entry1Hash);

    const result = verifyAuditChain([
      { eventType: 'EVENT_1', eventData: 'data1', hashSha256: entry1Hash, prevHashSha256: null },
      { eventType: 'EVENT_2', eventData: 'data2', hashSha256: entry2Hash, prevHashSha256: entry1Hash },
    ]);

    assert.equal(result.valid, true);
  });

  it('should detect a broken audit chain', () => {
    const entry1Hash = hashAuditEntry('EVENT_1', 'data1', null);

    const result = verifyAuditChain([
      { eventType: 'EVENT_1', eventData: 'data1', hashSha256: entry1Hash, prevHashSha256: null },
      { eventType: 'EVENT_2', eventData: 'data2', hashSha256: 'tampered_hash', prevHashSha256: entry1Hash },
    ]);

    assert.equal(result.valid, false);
    assert.equal(result.brokenAt, 1);
  });

  it('should create evidence links', () => {
    const link = linkEvidence('test evidence content', null);

    assert.ok(link.evidenceId);
    assert.equal(link.hashSha256.length, 64);
    assert.equal(link.parentEvidenceId, null);
  });
});

// ──────────────────────────────────────────
// Error Classification
// ──────────────────────────────────────────

describe('Error Classification', () => {
  it('should classify network errors', () => {
    const error = new Error('ECONNREFUSED: connection refused');
    const classified = classifyError(error);

    assert.equal(classified.category, 'NETWORK');
    assert.equal(classified.recoverable, true);
    assert.equal(classified.retryAfterMs, 5000);
  });

  it('should classify rate limit errors', () => {
    const error = new Error('429 Too Many Requests');
    const classified = classifyError(error);

    assert.equal(classified.category, 'RATE_LIMIT');
    assert.equal(classified.severity, 'warn');
    assert.equal(classified.recoverable, true);
  });

  it('should classify safety block errors', () => {
    const error = new Error('SAFETY_BLOCKED: destructive operation detected');
    const classified = classifyError(error);

    assert.equal(classified.category, 'SAFETY_BLOCK');
    assert.equal(classified.recoverable, false);
  });

  it('should classify database errors', () => {
    const error = new Error('SQLITE_BUSY: database is locked');
    const classified = classifyError(error);

    assert.equal(classified.category, 'DATABASE');
    assert.equal(classified.recoverable, true);
  });

  it('should classify timeout errors', () => {
    const error = new Error('Operation timed out after 30000ms');
    const classified = classifyError(error);

    assert.equal(classified.category, 'AGENT_TIMEOUT');
  });

  it('should include context in classification', () => {
    const error = new Error('Some error');
    const classified = classifyError(error, {
      sessionId: 'test-session',
      taskId: 'test-task',
      retryCount: 2,
      maxRetries: 5,
    });

    assert.equal(classified.sessionId, 'test-session');
    assert.equal(classified.taskId, 'test-task');
    assert.equal(classified.retryCount, 2);
    assert.equal(classified.maxRetries, 5);
  });

  it('should return category names', () => {
    assert.equal(getCategoryName('NETWORK'), 'Network Error');
    assert.equal(getCategoryName('SAFETY_BLOCK'), 'Safety Block');
    assert.equal(getCategoryName('RATE_LIMIT'), 'Rate Limit');
  });

  it('should return severity names', () => {
    assert.equal(getSeverityName('error'), 'ERROR');
    assert.equal(getSeverityName('warn'), 'WARNING');
    assert.equal(getSeverityName('fatal'), 'FATAL');
  });
});

// ──────────────────────────────────────────
// Exponential Backoff
// ──────────────────────────────────────────

describe('Exponential Backoff', () => {
  it('should calculate increasing delays', () => {
    const backoff = new ExponentialBackoff({
      initialDelayMs: 1000,
      multiplier: 2,
      maxDelayMs: 30000,
      jitter: false, // Disable jitter for deterministic testing
    });

    assert.equal(backoff.getNextDelay(0), 1000);
    assert.equal(backoff.getNextDelay(1), 2000);
    assert.equal(backoff.getNextDelay(2), 4000);
    assert.equal(backoff.getNextDelay(3), 8000);
  });

  it('should cap at maxDelayMs', () => {
    const backoff = new ExponentialBackoff({
      initialDelayMs: 1000,
      multiplier: 10,
      maxDelayMs: 5000,
      jitter: false,
    });

    assert.equal(backoff.getNextDelay(0), 1000);
    assert.equal(backoff.getNextDelay(1), 5000); // Capped
    assert.equal(backoff.getNextDelay(2), 5000); // Capped
  });

  it('should return -1 when max retries exceeded', () => {
    const backoff = new ExponentialBackoff({ maxRetries: 3 });
    assert.equal(backoff.getNextDelay(3), -1);
    assert.equal(backoff.getNextDelay(4), -1);
  });

  it('should execute and retry on failure', async () => {
    const backoff = new ExponentialBackoff({
      maxRetries: 3,
      initialDelayMs: 10, // Fast for testing
      jitter: false,
    });

    let attempts = 0;
    const result = await backoff.execute(async () => {
      attempts++;
      if (attempts < 3) throw new Error('Not yet');
      return 'success';
    });

    assert.equal(result, 'success');
    assert.equal(attempts, 3);
  });

  it('should throw after max retries exhausted', async () => {
    const backoff = new ExponentialBackoff({
      maxRetries: 2,
      initialDelayMs: 10,
      jitter: false,
    });

    await assert.rejects(
      () => backoff.execute(async () => { throw new Error('Always fails'); }),
      { message: 'Always fails' }
    );
  });

  it('should not retry when filter rejects error', async () => {
    const backoff = new ExponentialBackoff({
      maxRetries: 5,
      initialDelayMs: 10,
      jitter: false,
    });

    let attempts = 0;
    await assert.rejects(
      () => backoff.execute(
        async () => { attempts++; throw new Error('fatal error'); },
        { filter: () => false } // Never retry
      ),
      { message: 'fatal error' }
    );

    assert.equal(attempts, 1); // Only one attempt
  });
});
