/**
 * AUTONOMOUS MODE — Terminal Display Renderer
 *
 * Real-time task graph tree, progress bars, and status display.
 */
import { TaskNodeRow } from '../db/repositories/task-repo';
import { MetricsSnapshot } from '../db/repositories/metrics-repo';
/**
 * Render the task graph as a tree for terminal output.
 */
export declare function renderTaskTree(tasks: TaskNodeRow[]): string;
/**
 * Render a progress bar.
 */
export declare function renderProgressBar(label: string, value: number, width?: number): string;
/**
 * Render all 10 completion metrics as progress bars.
 */
export declare function renderMetrics(snapshot: MetricsSnapshot): string;
/**
 * Render the full status display.
 */
export declare function renderFullStatus(params: {
    sessionId: string;
    turnCount: number;
    tasks: TaskNodeRow[];
    metrics: MetricsSnapshot;
    convergenceVerdict: string;
    activeAgents: string[];
    tokensUsed: number;
    costUsd: number;
}): string;
//# sourceMappingURL=renderer.d.ts.map