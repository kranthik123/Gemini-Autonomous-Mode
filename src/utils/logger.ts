/**
 * AUTONOMOUS MODE — Structured Logger
 *
 * Lightweight structured logging using console with JSON formatting.
 * Avoids the heavy winston dependency by using a simple, focused
 * implementation that writes to stderr (keeping stdout clean for
 * hook JSON communication).
 */

import * as fs from 'fs';
import * as path from 'path';
import { PATHS } from '../config/loader';

// ──────────────────────────────────────────
// Log Levels
// ──────────────────────────────────────────

export type LogLevel = 'DEBUG' | 'INFO' | 'WARN' | 'ERROR' | 'FATAL';

const LOG_LEVEL_PRIORITY: Record<LogLevel, number> = {
  DEBUG: 0,
  INFO: 1,
  WARN: 2,
  ERROR: 3,
  FATAL: 4,
};

// ──────────────────────────────────────────
// Logger Class
// ──────────────────────────────────────────

export class Logger {
  private component: string;
  private minLevel: LogLevel;
  private logDir: string;
  private fileStream: fs.WriteStream | null = null;

  constructor(component: string, minLevel: LogLevel = 'INFO') {
    this.component = component;
    this.minLevel = minLevel;
    this.logDir = PATHS.logsDir;
  }

  private shouldLog(level: LogLevel): boolean {
    return LOG_LEVEL_PRIORITY[level] >= LOG_LEVEL_PRIORITY[this.minLevel];
  }

  private formatEntry(level: LogLevel, message: string, meta?: Record<string, unknown>): string {
    const entry = {
      timestamp: new Date().toISOString(),
      level,
      component: this.component,
      message,
      ...meta,
    };
    return JSON.stringify(entry);
  }

  private write(level: LogLevel, message: string, meta?: Record<string, unknown>): void {
    if (!this.shouldLog(level)) return;

    const formatted = this.formatEntry(level, message, meta);

    // Write to stderr (not stdout — hooks use stdout for JSON)
    const prefix = level === 'ERROR' || level === 'FATAL' ? '❌' :
                   level === 'WARN' ? '⚠️' :
                   level === 'DEBUG' ? '🔍' : 'ℹ️';
    process.stderr.write(`${prefix} [${this.component}] ${message}\n`);

    // Write to log file if directory exists
    this.writeToFile(formatted);
  }

  private writeToFile(entry: string): void {
    try {
      fs.mkdirSync(this.logDir, { recursive: true });
      const logFile = path.join(this.logDir, 'autonomous-mode.log');
      fs.appendFileSync(logFile, entry + '\n', 'utf-8');
    } catch {
      // Silently fail — logging should never crash the system
    }
  }

  debug(message: string, meta?: Record<string, unknown>): void {
    this.write('DEBUG', message, meta);
  }

  info(message: string, meta?: Record<string, unknown>): void {
    this.write('INFO', message, meta);
  }

  warn(message: string, meta?: Record<string, unknown>): void {
    this.write('WARN', message, meta);
  }

  error(message: string, meta?: Record<string, unknown>): void {
    this.write('ERROR', message, meta);
  }

  fatal(message: string, meta?: Record<string, unknown>): void {
    this.write('FATAL', message, meta);
  }

  /**
   * Create a child logger with a sub-component name.
   */
  child(subComponent: string): Logger {
    return new Logger(`${this.component}:${subComponent}`, this.minLevel);
  }

  /**
   * Set the minimum log level.
   */
  setLevel(level: LogLevel): void {
    this.minLevel = level;
  }
}

// ──────────────────────────────────────────
// Pre-configured Component Loggers
// ──────────────────────────────────────────

const globalLevel: LogLevel = (process.env.LOG_LEVEL?.toUpperCase() as LogLevel) || 'INFO';

export const log = {
  planner: new Logger('PLANNER', globalLevel),
  executor: new Logger('EXECUTOR', globalLevel),
  validator: new Logger('VALIDATOR', globalLevel),
  verifier: new Logger('VERIFIER', globalLevel),
  recovery: new Logger('RECOVERY', globalLevel),
  convergence: new Logger('CONVERGENCE', globalLevel),
  orchestrator: new Logger('ORCHESTRATOR', globalLevel),
  stateMachine: new Logger('STATE_MACHINE', globalLevel),
  queue: new Logger('EXECUTION_QUEUE', globalLevel),
  ipc: new Logger('IPC_DAEMON', globalLevel),
  database: new Logger('DATABASE', globalLevel),
  security: new Logger('SECURITY', globalLevel),
  audit: new Logger('AUDIT', globalLevel),
  hooks: new Logger('HOOKS', globalLevel),
};
