/**
 * AUTONOMOUS MODE — Orchestrator Daemon
 *
 * The central brain. Spawned on SessionStart, shut down on SessionEnd.
 * Hook scripts communicate with this daemon via a Unix domain socket.
 * The daemon drives the autonomous loop: reading task state from SQLite,
 * making scheduling decisions, spawning sub-agents, and writing results.
 */
import Database from 'better-sqlite3';
import { SessionRepository } from '../db/repositories/session-repo';
import { TaskRepository } from '../db/repositories/task-repo';
import { EvidenceRepository } from '../db/repositories/evidence-repo';
import { ValidationRepository } from '../db/repositories/validation-repo';
import { MetricsRepository } from '../db/repositories/metrics-repo';
import { AuditRepository } from '../db/repositories/audit-repo';
import { Scheduler, ConcurrencyState } from './scheduler';
import { AutonomousConfig } from '../config/defaults';
export interface HookRequest {
    hookEvent: string;
    sessionId?: string;
    cwd?: string;
    timestamp: string;
    payload?: Record<string, unknown>;
}
export interface HookResponse {
    systemMessage?: string;
    continue?: boolean;
    decision?: 'allow' | 'deny' | 'block';
    reason?: string;
    stopReason?: string;
    suppressOutput?: boolean;
    hookSpecificOutput?: Record<string, unknown>;
    payload?: Record<string, unknown>;
}
interface OrchestratorState {
    sessionId: string;
    db: Database.Database;
    config: AutonomousConfig;
    sessionRepo: SessionRepository;
    taskRepo: TaskRepository;
    evidenceRepo: EvidenceRepository;
    validationRepo: ValidationRepository;
    metricsRepo: MetricsRepository;
    auditRepo: AuditRepository;
    scheduler: Scheduler;
    concurrency: ConcurrencyState;
    isShuttingDown: boolean;
    turnCount: number;
}
export declare function getSocketPath(): string;
/**
 * Initialize the orchestrator for a new or resumed session.
 */
export declare function initializeSession(sessionId?: string): OrchestratorState;
/**
 * Handle a hook event from a hook script.
 */
export declare function handleHookEvent(request: HookRequest): HookResponse;
export declare function startDaemon(): void;
export {};
//# sourceMappingURL=daemon.d.ts.map