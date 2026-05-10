"use strict";
/**
 * AUTONOMOUS MODE — CONVERGENCE MONITOR Sub-Agent
 *
 * Evaluates overall session convergence. Timer-driven, max 1 concurrent.
 */
Object.defineProperty(exports, "__esModule", { value: true });
exports.ConvergenceMonitorAgent = void 0;
const base_agent_1 = require("./base-agent");
class ConvergenceMonitorAgent extends base_agent_1.BaseAgent {
    role = 'CONVERGENCE_MONITOR';
    maxRetries = 2;
    buildPrompt(input) {
        const taskSummary = input.taskGraph
            .map(t => `  [${t.state}] ${t.taskId.slice(0, 8)}: ${t.description.slice(0, 50)} (conf=${(t.confidence * 100).toFixed(0)}%, risk=${(t.risk * 100).toFixed(0)}%)`)
            .join('\n');
        const latestMetrics = input.metricsHistory.length > 0
            ? input.metricsHistory[input.metricsHistory.length - 1]
            : null;
        const metricsStr = latestMetrics
            ? Object.entries(latestMetrics)
                .filter(([k]) => k !== 'recordedAt')
                .map(([k, v]) => `  ${k}: ${typeof v === 'number' ? v.toFixed(1) : v}%`)
                .join('\n')
            : '  (no metrics yet)';
        return `[AUTONOMOUS MODE — CONVERGENCE MONITOR]

You are the CONVERGENCE MONITOR. Evaluate overall session progress toward verified convergence.

SESSION DURATION: ${input.sessionDurationMinutes} minutes

TASK GRAPH (${input.taskGraph.length} tasks):
${taskSummary}

LATEST METRICS:
${metricsStr}

METRICS TREND (last ${input.metricsHistory.length} snapshots):
${input.metricsHistory.length >= 2 ? 'Trend data available for analysis' : 'Insufficient data for trend'}

RULES:
1. COMPLETE: All 10 metrics at 100%
2. STABLE: All metrics above threshold, recent verifier passes consistent
3. CONVERGING: Metrics trending upward
4. DIVERGING: Metrics trending downward or stagnating despite work
5. Identify risks to convergence

OUTPUT FORMAT (respond with JSON only):
\`\`\`json
{
  "verdict": "CONVERGING|STABLE|DIVERGING|COMPLETE",
  "metricsSnapshot": {"metric_name": value},
  "risks": [{"risk": "...", "severity": "HIGH|MEDIUM|LOW"}],
  "recommendation": "what should happen next",
  "reasoning": "..."
}
\`\`\``;
    }
    parseOutput(responseText) {
        const json = this.extractJson(responseText);
        return {
            verdict: json.verdict ?? 'CONVERGING',
            metricsSnapshot: json.metricsSnapshot ?? {},
            risks: json.risks ?? [],
            recommendation: json.recommendation ?? '',
            reasoning: json.reasoning ?? '',
        };
    }
    validateOutput(output) {
        const valid = ['CONVERGING', 'STABLE', 'DIVERGING', 'COMPLETE'];
        if (!valid.includes(output.verdict))
            return `verdict must be: ${valid.join(', ')}`;
        return null;
    }
}
exports.ConvergenceMonitorAgent = ConvergenceMonitorAgent;
//# sourceMappingURL=convergence-monitor.js.map