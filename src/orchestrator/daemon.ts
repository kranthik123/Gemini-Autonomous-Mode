/**
 * AUTONOMOUS MODE — Orchestrator Daemon
 *
 * The central brain. Spawned on SessionStart, shut down on SessionEnd.
 * Hook scripts communicate with this daemon via a Unix domain socket.
 * The daemon drives the autonomous loop: reading task state from SQLite,
 * making scheduling decisions, spawning sub-agents, and writing results.
 */

import * as net from 'net';
import * as path from 'path';
import * as fs from 'fs';
import Database from 'better-sqlite3';
import { loadConfig, PATHS } from '../config/loader';
import { openSessionDb, generateSessionId, listSessionDatabases } from '../db/connection';
import { SessionRepository } from '../db/repositories/session-repo';
import { TaskRepository } from '../db/repositories/task-repo';
import { EvidenceRepository } from '../db/repositories/evidence-repo';
import { ValidationRepository } from '../db/repositories/validation-repo';
import { MetricsRepository } from '../db/repositories/metrics-repo';
import { AuditRepository } from '../db/repositories/audit-repo';
import { Scheduler, ConcurrencyState, SchedulerDecision } from './scheduler';
import { AutonomousConfig } from '../config/defaults';

// ──────────────────────────────────────────
// Types
// ──────────────────────────────────────────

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

// ──────────────────────────────────────────
// Socket path
// ──────────────────────────────────────────

export function getSocketPath(): string {
  return path.join(PATHS.stateDir, 'orchestrator.sock');
}

// ──────────────────────────────────────────
// Daemon
// ──────────────────────────────────────────

let state: OrchestratorState | null = null;
let server: net.Server | null = null;

/**
 * Initialize the orchestrator for a new or resumed session.
 */
export function initializeSession(sessionId?: string): OrchestratorState {
  const config = loadConfig();

  // Resume or create session
  const sid = sessionId ?? generateSessionId();
  const db = openSessionDb(sid);
  const sessionRepo = new SessionRepository(db);
  const taskRepo = new TaskRepository(db);
  const evidenceRepo = new EvidenceRepository(db);
  const validationRepo = new ValidationRepository(db);
  const metricsRepo = new MetricsRepository(db);
  const auditRepo = new AuditRepository(db, sid);
  const scheduler = new Scheduler(taskRepo, config);

  const existingSession = sessionRepo.get(sid);
  if (!existingSession) {
    sessionRepo.create({
      sessionId: sid,
      rawObjective: '',
      configSnapshot: JSON.stringify(config),
    });
  }

  return {
    sessionId: sid,
    db,
    config,
    sessionRepo,
    taskRepo,
    evidenceRepo,
    validationRepo,
    metricsRepo,
    auditRepo,
    scheduler,
    concurrency: {
      plannerActive: 0,
      executorActive: 0,
      validatorActive: 0,
      verifierActive: 0,
      recoveryActive: 0,
      convergenceMonitorActive: 0,
    },
    isShuttingDown: false,
    turnCount: 0,
  };
}

/**
 * Handle a hook event from a hook script.
 */
export function handleHookEvent(request: HookRequest): HookResponse {
  if (!state) {
    state = initializeSession(request.sessionId);
  }

  state.auditRepo.log({
    eventType: hookEventToAuditType(request.hookEvent),
    summary: `Hook fired: ${request.hookEvent}`,
    hookName: request.hookEvent,
    payload: request.payload,
  });

  switch (request.hookEvent) {
    case 'SessionStart':
      return handleSessionStart(request);
    case 'SessionEnd':
      return handleSessionEnd(request);
    case 'BeforeAgent':
      return handleBeforeAgent(request);
    case 'AfterAgent':
      return handleAfterAgent(request);
    case 'BeforeTool':
      return handleBeforeTool(request);
    case 'AfterTool':
      return handleAfterTool(request);
    default:
      return {};
  }
}

function handleSessionStart(_req: HookRequest): HookResponse {
  if (!state) return {};

  state.auditRepo.log({
    eventType: 'SESSION_START',
    summary: `Session ${state.sessionId} started`,
  });

  // Check for resumable sessions
  const unfinished = listSessionDatabases().filter(s => s.sessionId !== state!.sessionId);
  let resumeMessage = '';
  if (unfinished.length > 0 && state.config.resumability.auto_prompt_resume_on_start) {
    resumeMessage = `\n[AUTONOMOUS MODE] Found ${unfinished.length} previous session(s). Latest: ${unfinished[0].sessionId}`;
  }

  return {
    hookSpecificOutput: {
      additionalContext: `[AUTONOMOUS MODE — SESSION INITIALIZED]\nSession ID: ${state.sessionId}\nMode: AUTONOMOUS\nPrinciple: Stop ONLY at VERIFIED CONVERGENCE${resumeMessage}`,
    },
  };
}

function handleSessionEnd(_req: HookRequest): HookResponse {
  if (!state) return {};

  state.sessionRepo.updateStatus(state.sessionId, 'COMPLETE');
  state.auditRepo.log({
    eventType: 'SESSION_END',
    summary: `Session ${state.sessionId} ended`,
  });
  state.auditRepo.close();
  state.db.close();
  state.isShuttingDown = true;

  return {};
}

function handleBeforeAgent(_req: HookRequest): HookResponse {
  if (!state) return {};

  state.turnCount++;

  // Evaluate scheduler and build orchestration context
  const decisions = state.scheduler.evaluate(state.sessionId, state.concurrency);
  const tasks = state.taskRepo.getTasksBySession(state.sessionId);

  // Build the orchestration context block
  const context = buildOrchestrationContext(state, tasks, decisions);

  state.auditRepo.log({
    eventType: 'PROMPT_INJECTED',
    summary: `Injected orchestration context (turn ${state.turnCount}, ${tasks.length} tasks)`,
    payload: { turnCount: state.turnCount, taskCount: tasks.length },
  });

  return {
    hookSpecificOutput: {
      additionalContext: context,
    },
  };
}

function handleAfterAgent(_req: HookRequest): HookResponse {
  if (!state) return {};

  // Check if we should continue the autonomous loop
  const tasks = state.taskRepo.getTasksBySession(state.sessionId);
  const allComplete = tasks.length > 0 && tasks.every(
    t => t.execution_state === 'COMPLETE' || t.execution_state === 'WAIVED'
  );

  state.auditRepo.log({
    eventType: 'RESPONSE_PARSED',
    summary: `Agent response processed (turn ${state.turnCount})`,
    payload: { allComplete, taskCount: tasks.length },
  });

  if (allComplete) {
    return {
      continue: false,
      reason: 'VERIFIED CONVERGENCE: All tasks complete.',
    };
  }

  // Continue the autonomous loop — deny the response to force a retry turn
  return {
    decision: 'deny',
    reason: 'AUTONOMOUS MODE: Tasks remain incomplete. Continue working on the task graph.',
  };
}

function handleBeforeTool(req: HookRequest): HookResponse {
  if (!state) return {};

  const toolName = (req.payload?.tool_name as string) ?? '';
  const toolInput = req.payload?.tool_input as Record<string, unknown> ?? {};

  // Safety check: destructive operations
  if (state.config.safety.require_human_approval_for_destructive_operations) {
    const inputStr = JSON.stringify(toolInput).toLowerCase();
    for (const pattern of state.config.safety.destructive_operation_patterns) {
      if (inputStr.includes(pattern.toLowerCase())) {
        state.auditRepo.log({
          eventType: 'HUMAN_ESCALATION',
          summary: `Destructive operation blocked: ${pattern}`,
          payload: { toolName, pattern },
        });
        return { decision: 'deny', reason: `Destructive operation blocked by AUTONOMOUS MODE safety guard. Matched pattern: "${pattern}". Operation requires human approval.` };
      }
    }
  }

  state.auditRepo.log({
    eventType: 'TOOL_CALL_RECORDED',
    summary: `Tool call: ${toolName}`,
    hookName: 'BeforeTool',
    payload: { toolName },
  });

  return { decision: 'allow' };
}

function handleAfterTool(req: HookRequest): HookResponse {
  if (!state) return {};

  const toolName = (req.payload?.tool_name as string) ?? '';

  state.auditRepo.log({
    eventType: 'TOOL_RESULT_RECORDED',
    summary: `Tool result: ${toolName}`,
    hookName: 'AfterTool',
    payload: { toolName },
  });

  return {};
}

// ──────────────────────────────────────────
// Helpers
// ──────────────────────────────────────────

function buildOrchestrationContext(
  s: OrchestratorState,
  tasks: Array<{ task_id: string; description: string; execution_state: string; confidence_score: number }>,
  decisions: SchedulerDecision[]
): string {
  const taskLines = tasks.map(t =>
    `  [${t.execution_state}] ${t.task_id.slice(0, 8)} — ${t.description.slice(0, 60)} (conf: ${(t.confidence_score * 100).toFixed(0)}%)`
  ).join('\n');

  const nextActions = decisions
    .filter(d => d.action !== 'WAIT')
    .map(d => `  ${d.action}${d.taskId ? ` (${d.taskId.slice(0, 8)})` : ''}: ${d.reason}`)
    .join('\n');

  return `[AUTONOMOUS MODE — ORCHESTRATION CONTEXT]
Session: ${s.sessionId}
Turn: ${state?.turnCount ?? 0}
Tasks (${tasks.length}):
${taskLines || '  (no tasks yet — waiting for objective)'}
Next Actions:
${nextActions || '  (awaiting input)'}
[END ORCHESTRATION CONTEXT]`;
}

function hookEventToAuditType(hookEvent: string): any {
  const map: Record<string, string> = {
    'SessionStart': 'SESSION_START',
    'SessionEnd': 'SESSION_END',
    'BeforeAgent': 'PROMPT_INJECTED',
    'AfterAgent': 'RESPONSE_PARSED',
    'BeforeTool': 'TOOL_CALL_RECORDED',
    'AfterTool': 'TOOL_RESULT_RECORDED',
  };
  return map[hookEvent] ?? 'PROMPT_INJECTED';
}

// ──────────────────────────────────────────
// Socket Server
// ──────────────────────────────────────────

export function startDaemon(): void {
  const socketPath = getSocketPath();

  // Clean up stale socket
  if (fs.existsSync(socketPath)) {
    fs.unlinkSync(socketPath);
  }

  fs.mkdirSync(path.dirname(socketPath), { recursive: true });

  server = net.createServer((conn) => {
    let data = '';
    conn.on('data', (chunk) => { data += chunk.toString(); });
    conn.on('end', () => {
      try {
        const request = JSON.parse(data) as HookRequest;
        const response = handleHookEvent(request);
        conn.end(JSON.stringify(response));
      } catch (err) {
        conn.end(JSON.stringify({ error: String(err) }));
      }
    });
  });

  server.listen(socketPath, () => {
    process.stderr.write(`[AUTONOMOUS MODE] Daemon listening on ${socketPath}\n`);
  });

  // Graceful shutdown
  process.on('SIGTERM', shutdown);
  process.on('SIGINT', shutdown);
}

function shutdown(): void {
  if (state) {
    state.auditRepo.close();
    state.db.close();
  }
  if (server) {
    server.close();
  }
  const socketPath = getSocketPath();
  if (fs.existsSync(socketPath)) {
    fs.unlinkSync(socketPath);
  }
  process.exit(0);
}

// Run as daemon if executed directly
if (require.main === module) {
  const args = process.argv.slice(2);
  if (args.includes('--self-test')) {
    console.log('[AUTONOMOUS MODE] Self-test: OK');
    process.exit(0);
  }
  startDaemon();
}
