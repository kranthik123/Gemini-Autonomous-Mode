/**
 * AUTONOMOUS MODE — Sandbox Guard
 *
 * Higher-level wrapper around the safety/guards.ts functions.
 * Provides a unified API for path enforcement, pattern blocking,
 * and output scanning.
 */

import { AutonomousConfig } from '../config/defaults';
import {
  isDestructiveOperation,
  isWithinSandbox,
} from '../safety/guards';

export interface ScanResult {
  blocked: boolean;
  reason: string;
  matchedPattern?: string;
}

export class SandboxGuard {
  private readonly sandboxEnabled: boolean;
  private readonly allowedPaths: string[];
  private readonly blockedPatterns: string[];
  private readonly requireApproval: boolean;

  constructor(config: AutonomousConfig['safety']) {
    this.sandboxEnabled = config.sandbox_mode;
    this.allowedPaths = config.sandbox_allowed_paths;
    this.blockedPatterns = config.destructive_operation_patterns;
    this.requireApproval = config.require_human_approval_for_destructive_operations;
  }

  /**
   * Check if a file path is allowed under the sandbox policy.
   */
  isPathAllowed(filePath: string): boolean {
    if (!this.sandboxEnabled) return true;
    return isWithinSandbox(filePath, this.allowedPaths);
  }

  /**
   * Scan tool input or output for dangerous content.
   */
  scanContent(content: string): ScanResult {
    // Check for destructive operations
    const result = isDestructiveOperation(content, this.blockedPatterns);

    if (result.destructive) {
      return {
        blocked: this.requireApproval,
        reason: `Destructive operation detected: ${result.matchedPattern}`,
        matchedPattern: result.matchedPattern,
      };
    }

    return { blocked: false, reason: '' };
  }

  /**
   * Scan a tool call for safety violations.
   * Returns a ScanResult indicating if the call should be blocked.
   */
  scanToolCall(toolName: string, toolInput: string): ScanResult {
    // Always scan the input content
    const contentScan = this.scanContent(toolInput);
    if (contentScan.blocked) return contentScan;

    // Check sandbox paths for file operations
    if (this.sandboxEnabled && this.isFileOperation(toolName)) {
      const paths = this.extractPaths(toolInput);
      for (const p of paths) {
        if (!this.isPathAllowed(p)) {
          return {
            blocked: true,
            reason: `Path outside sandbox: ${p}`,
          };
        }
      }
    }

    return { blocked: false, reason: '' };
  }

  /**
   * Get the list of blocked patterns for display.
   */
  getBlockedPatterns(): string[] {
    return [...this.blockedPatterns];
  }

  private isFileOperation(toolName: string): boolean {
    const fileOps = ['write_file', 'read_file', 'delete_file', 'edit_file', 'create_file'];
    return fileOps.includes(toolName.toLowerCase());
  }

  private extractPaths(input: string): string[] {
    // Simple path extraction — look for absolute paths
    const pathPattern = /(?:\/[\w.-]+)+/g;
    return (input.match(pathPattern) ?? []);
  }
}
