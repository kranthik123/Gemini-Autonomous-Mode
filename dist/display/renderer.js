"use strict";
/**
 * AUTONOMOUS MODE — Terminal Display Renderer
 *
 * Real-time task graph tree, progress bars, and status display.
 */
Object.defineProperty(exports, "__esModule", { value: true });
exports.renderTaskTree = renderTaskTree;
exports.renderProgressBar = renderProgressBar;
exports.renderMetrics = renderMetrics;
exports.renderFullStatus = renderFullStatus;
const state_machine_1 = require("../orchestrator/state-machine");
/**
 * Render the task graph as a tree for terminal output.
 */
function renderTaskTree(tasks) {
    if (tasks.length === 0)
        return '  (no tasks)';
    // Build parent-child map
    const childMap = new Map();
    for (const task of tasks) {
        const parentId = task.parent_task_id ?? null;
        const children = childMap.get(parentId) ?? [];
        children.push(task);
        childMap.set(parentId, children);
    }
    const lines = [];
    renderNode(null, '', true, childMap, lines);
    return lines.join('\n');
}
function renderNode(parentId, prefix, isLast, childMap, lines) {
    const children = childMap.get(parentId) ?? [];
    for (let i = 0; i < children.length; i++) {
        const task = children[i];
        const last = i === children.length - 1;
        const connector = parentId === null ? '' : (last ? '└── ' : '├── ');
        const color = (0, state_machine_1.stateColor)(task.execution_state);
        const abbrev = (0, state_machine_1.stateAbbreviation)(task.execution_state);
        const conf = (task.confidence_score * 100).toFixed(0);
        lines.push(`${prefix}${connector}${color}[${abbrev}]${state_machine_1.RESET_COLOR} ${task.task_id.slice(0, 8)} — ${task.description.slice(0, 50)} (${conf}%)`);
        const newPrefix = parentId === null ? '' : prefix + (last ? '    ' : '│   ');
        renderNode(task.task_id, newPrefix, last, childMap, lines);
    }
}
/**
 * Render a progress bar.
 */
function renderProgressBar(label, value, width = 30) {
    const filled = Math.round((value / 100) * width);
    const empty = width - filled;
    const bar = '█'.repeat(filled) + '░'.repeat(empty);
    const color = value >= 100 ? '\x1b[92m' : value >= 80 ? '\x1b[32m' : value >= 50 ? '\x1b[33m' : '\x1b[31m';
    return `  ${label.padEnd(28)} ${color}${bar}${state_machine_1.RESET_COLOR} ${value.toFixed(1)}%`;
}
/**
 * Render all 10 completion metrics as progress bars.
 */
function renderMetrics(snapshot) {
    return [
        renderProgressBar('Execution', snapshot.executionPct),
        renderProgressBar('Validation', snapshot.validationPct),
        renderProgressBar('Verification', snapshot.verificationPct),
        renderProgressBar('Dependencies', snapshot.dependencyPct),
        renderProgressBar('Confidence-Weighted', snapshot.confidenceWeightedPct),
        renderProgressBar('Risk-Adjusted', snapshot.riskAdjustedPct),
        renderProgressBar('Convergence Stability', snapshot.convergenceStabilityPct),
        renderProgressBar('Requirement Coverage', snapshot.requirementCoveragePct),
        renderProgressBar('Edge Case Coverage', snapshot.edgeCaseCoveragePct),
        renderProgressBar('Recovery Readiness', snapshot.recoveryReadinessPct),
    ].join('\n');
}
/**
 * Render the full status display.
 */
function renderFullStatus(params) {
    return `
╔══════════════════════════════════════════════════════════╗
║  AUTONOMOUS MODE — Session Status                        ║
╠══════════════════════════════════════════════════════════╣
  Session: ${params.sessionId}
  Turn: ${params.turnCount}
  Convergence: ${params.convergenceVerdict}
  Active Agents: ${params.activeAgents.join(', ') || '(none)'}
  Resources: ${params.tokensUsed.toLocaleString()} tokens (~$${params.costUsd.toFixed(4)})

─── Task Graph ────────────────────────────────────────────
${renderTaskTree(params.tasks)}

─── Completion Metrics ────────────────────────────────────
${renderMetrics(params.metrics)}
╚══════════════════════════════════════════════════════════╝`;
}
//# sourceMappingURL=renderer.js.map