/**
 * AUTONOMOUS MODE — Crypto Utilities
 *
 * SHA-256 hashing for audit log integrity and evidence chain linking.
 * Uses Node.js built-in crypto module (no external dependencies).
 */

import * as crypto from 'crypto';

/**
 * Generate a SHA-256 hash of the given content.
 * Returns a 64-character lowercase hex string.
 */
export function hashContent(content: string): string {
  return crypto.createHash('sha256').update(content, 'utf-8').digest('hex');
}

/**
 * Generate a SHA-256 hash for an audit log entry, chaining to the previous hash.
 * This creates an append-only, tamper-evident log.
 */
export function hashAuditEntry(
  eventType: string,
  eventData: string,
  prevHash: string | null
): string {
  const payload = `${prevHash ?? 'GENESIS'}:${eventType}:${eventData}`;
  return hashContent(payload);
}

/**
 * Verify the integrity of an audit chain.
 * Each entry's hash must match the hash of its content + the previous entry's hash.
 */
export function verifyAuditChain(
  entries: Array<{
    eventType: string;
    eventData: string;
    hashSha256: string;
    prevHashSha256: string | null;
  }>
): { valid: boolean; brokenAt?: number; error?: string } {
  for (let i = 0; i < entries.length; i++) {
    const entry = entries[i];
    const expectedHash = hashAuditEntry(
      entry.eventType,
      entry.eventData,
      entry.prevHashSha256
    );

    if (expectedHash !== entry.hashSha256) {
      return {
        valid: false,
        brokenAt: i,
        error: `Hash mismatch at entry ${i}: expected ${expectedHash.slice(0, 16)}..., got ${entry.hashSha256.slice(0, 16)}...`,
      };
    }
  }

  return { valid: true };
}

/**
 * Create an evidence chain link with a computed hash.
 */
export function linkEvidence(
  content: string,
  parentEvidenceId: string | null
): {
  evidenceId: string;
  hashSha256: string;
  parentEvidenceId: string | null;
} {
  return {
    evidenceId: crypto.randomUUID(),
    hashSha256: hashContent(content),
    parentEvidenceId,
  };
}

/**
 * Generate a unique ID using crypto.randomUUID().
 */
export function generateId(): string {
  return crypto.randomUUID();
}
