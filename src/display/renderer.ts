/**
 * AUTONOMOUS MODE — Terminal Display Renderer
 *
 * Real-time task graph tree, progress bars, and status display.
 */

import { TaskNodeRow } from '../db/repositories/task-repo';
import { MetricsSnapshot } from '../db/repositories/metrics-repo';
import { stateAbbreviation, stateColor, RESET_COLOR } from '../orchestrator/state-machine';

/**
 * Render the task graph as a tree for terminal output.
 */
export function renderTaskTree(tasks: TaskNodeRow[]): string {
  if (tasks.length === 0) return '  (no tasks)';

  // Build parent-child map
  const childMap = new Map<string | null, TaskNodeRow[]>();
  for (const task of tasks) {
    const parentId = task.parent_task_id ?? null;
    const children = childMap.get(parentId) ?? [];
    children.push(task);
    childMap.set(parentId, children);
  }

  const lines: string[] = [];
  renderNode(null, '', true, childMap, lines);
  return lines.join('\n');
}

function renderNode(
  parentId: string | null,
  prefix: string,
  isLast: boolean,
  childMap: Map<string | null, TaskNodeRow[]>,
  lines: string[]
): void {
  const children = childMap.get(parentId) ?? [];

  for (let i = 0; i < children.length; i++) {
    const task = children[i];
    const last = i === children.length - 1;
    const connector = parentId === null ? '' : (last ? '└── ' : '├── ');
    const color = stateColor(task.execution_state);
    const abbrev = stateAbbreviation(task.execution_state);
    const conf = (task.confidence_score * 100).toFixed(0);

    lines.push(
      `${prefix}${connector}${color}[${abbrev}]${RESET_COLOR} ${task.task_id.slice(0, 8)} — ${task.description.slice(0, 50)} (${conf}%)`
    );

    const newPrefix = parentId === null ? '' : prefix + (last ? '    ' : '│   ');
    renderNode(task.task_id, newPrefix, last, childMap, lines);
  }
}

/**
 * Render a progress bar.
 */
export function renderProgressBar(label: string, value: number, width: number = 30): string {
  const filled = Math.round((value / 100) * width);
  const empty = width - filled;
  const bar = '█'.repeat(filled) + '░'.repeat(empty);
  const color = value >= 100 ? '\x1b[92m' : value >= 80 ? '\x1b[32m' : value >= 50 ? '\x1b[33m' : '\x1b[31m';
  return `  ${label.padEnd(28)} ${color}${bar}${RESET_COLOR} ${value.toFixed(1)}%`;
}

/**
 * Render all 10 completion metrics as progress bars.
 */
export function renderMetrics(snapshot: MetricsSnapshot): string {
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
export function renderFullStatus(params: {
  sessionId: string;
  turnCount: number;
  tasks: TaskNodeRow[];
  metrics: MetricsSnapshot;
  convergenceVerdict: string;
  activeAgents: string[];
  tokensUsed: number;
  costUsd: number;
}): string {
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
