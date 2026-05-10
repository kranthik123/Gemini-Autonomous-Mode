"use strict";
/**
 * AUTONOMOUS MODE — Orchestrator Daemon
 *
 * The central brain. Spawned on SessionStart, shut down on SessionEnd.
 * Hook scripts communicate with this daemon via a Unix domain socket.
 * The daemon drives the autonomous loop: reading task state from SQLite,
 * making scheduling decisions, spawning sub-agents, and writing results.
 */
var __createBinding = (this && this.__createBinding) || (Object.create ? (function(o, m, k, k2) {
    if (k2 === undefined) k2 = k;
    var desc = Object.getOwnPropertyDescriptor(m, k);
    if (!desc || ("get" in desc ? !m.__esModule : desc.writable || desc.configurable)) {
      desc = { enumerable: true, get: function() { return m[k]; } };
    }
    Object.defineProperty(o, k2, desc);
}) : (function(o, m, k, k2) {
    if (k2 === undefined) k2 = k;
    o[k2] = m[k];
}));
var __setModuleDefault = (this && this.__setModuleDefault) || (Object.create ? (function(o, v) {
    Object.defineProperty(o, "default", { enumerable: true, value: v });
}) : function(o, v) {
    o["default"] = v;
});
var __importStar = (this && this.__importStar) || (function () {
    var ownKeys = function(o) {
        ownKeys = Object.getOwnPropertyNames || function (o) {
            var ar = [];
            for (var k in o) if (Object.prototype.hasOwnProperty.call(o, k)) ar[ar.length] = k;
            return ar;
        };
        return ownKeys(o);
    };
    return function (mod) {
        if (mod && mod.__esModule) return mod;
        var result = {};
        if (mod != null) for (var k = ownKeys(mod), i = 0; i < k.length; i++) if (k[i] !== "default") __createBinding(result, mod, k[i]);
        __setModuleDefault(result, mod);
        return result;
    };
})();
Object.defineProperty(exports, "__esModule", { value: true });
exports.getSocketPath = getSocketPath;
exports.initializeSession = initializeSession;
exports.handleHookEvent = handleHookEvent;
exports.startDaemon = startDaemon;
const net = __importStar(require("net"));
const path = __importStar(require("path"));
const fs = __importStar(require("fs"));
const loader_1 = require("../config/loader");
const connection_1 = require("../db/connection");
const session_repo_1 = require("../db/repositories/session-repo");
const task_repo_1 = require("../db/repositories/task-repo");
const evidence_repo_1 = require("../db/repositories/evidence-repo");
const validation_repo_1 = require("../db/repositories/validation-repo");
const metrics_repo_1 = require("../db/repositories/metrics-repo");
const audit_repo_1 = require("../db/repositories/audit-repo");
const scheduler_1 = require("./scheduler");
// ──────────────────────────────────────────
// Socket path
// ──────────────────────────────────────────
function getSocketPath() {
    return path.join(loader_1.PATHS.stateDir, 'orchestrator.sock');
}
// ──────────────────────────────────────────
// Daemon
// ──────────────────────────────────────────
let state = null;
let server = null;
/**
 * Initialize the orchestrator for a new or resumed session.
 */
function initializeSession(sessionId) {
    const config = (0, loader_1.loadConfig)();
    // Resume or create session
    const sid = sessionId ?? (0, connection_1.generateSessionId)();
    const db = (0, connection_1.openSessionDb)(sid);
    const sessionRepo = new session_repo_1.SessionRepository(db);
    const taskRepo = new task_repo_1.TaskRepository(db);
    const evidenceRepo = new evidence_repo_1.EvidenceRepository(db);
    const validationRepo = new validation_repo_1.ValidationRepository(db);
    const metricsRepo = new metrics_repo_1.MetricsRepository(db);
    const auditRepo = new audit_repo_1.AuditRepository(db, sid);
    const scheduler = new scheduler_1.Scheduler(taskRepo, config);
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
function handleHookEvent(request) {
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
function handleSessionStart(_req) {
    if (!state)
        return {};
    state.auditRepo.log({
        eventType: 'SESSION_START',
        summary: `Session ${state.sessionId} started`,
    });
    // Check for resumable sessions
    const unfinished = (0, connection_1.listSessionDatabases)().filter(s => s.sessionId !== state.sessionId);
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
function handleSessionEnd(_req) {
    if (!state)
        return {};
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
function handleBeforeAgent(_req) {
    if (!state)
        return {};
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
function handleAfterAgent(_req) {
    if (!state)
        return {};
    // Check if we should continue the autonomous loop
    const tasks = state.taskRepo.getTasksBySession(state.sessionId);
    const allComplete = tasks.length > 0 && tasks.every(t => t.execution_state === 'COMPLETE' || t.execution_state === 'WAIVED');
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
function handleBeforeTool(req) {
    if (!state)
        return {};
    const toolName = req.payload?.tool_name ?? '';
    const toolInput = req.payload?.tool_input ?? {};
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
function handleAfterTool(req) {
    if (!state)
        return {};
    const toolName = req.payload?.tool_name ?? '';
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
function buildOrchestrationContext(s, tasks, decisions) {
    const taskLines = tasks.map(t => `  [${t.execution_state}] ${t.task_id.slice(0, 8)} — ${t.description.slice(0, 60)} (conf: ${(t.confidence_score * 100).toFixed(0)}%)`).join('\n');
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
function hookEventToAuditType(hookEvent) {
    const map = {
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
function startDaemon() {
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
                const request = JSON.parse(data);
                const response = handleHookEvent(request);
                conn.end(JSON.stringify(response));
            }
            catch (err) {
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
function shutdown() {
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
//# sourceMappingURL=daemon.js.map