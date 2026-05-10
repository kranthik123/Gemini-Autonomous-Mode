"use strict";
/**
 * AUTONOMOUS MODE — RECOVERY AGENT Sub-Agent
 *
 * Root cause analysis and repair planning for failed tasks.
 * Rejects duplicate repair plans. Escalates after 3 failures.
 */
Object.defineProperty(exports, "__esModule", { value: true });
exports.RecoveryAgent = void 0;
const base_agent_1 = require("./base-agent");
class RecoveryAgent extends base_agent_1.BaseAgent {
    role = 'RECOVERY_AGENT';
    maxRetries = 3;
    buildPrompt(input) {
        const retryHistory = input.retryHistory.length > 0
            ? input.retryHistory.map(r => `  Attempt ${r.attempt}: ${r.reason}\n    Plan: ${r.repairPlan}`).join('\n')
            : '  (first failure)';
        return `[AUTONOMOUS MODE — RECOVERY AGENT]

You are the RECOVERY AGENT. A task has failed and you must analyze the root cause and propose a repair plan.

FAILED TASK:
  ${input.failedTask.description}
  State: ${input.failedTask.state}
  Retry Count: ${input.retryHistory.length}

FAILURE EVIDENCE:
${input.failureEvidence.map(e => `  [${e.type}/${e.result}] ${e.snippet.slice(0, 200)}`).join('\n') || '  (none)'}

ERRORS:
${input.errors.map(e => `  - ${e}`).join('\n') || '  (none)'}

PREVIOUS ATTEMPTS:
${retryHistory}

${input.verifierOutputs.length > 0 ? `VERIFIER FEEDBACK:\n${input.verifierOutputs.map(v => `  Verdict: ${v.verdict} (conf: ${v.confidenceScore})\n  Challenges: ${v.challenges.map(c => c.concern).join('; ')}`).join('\n')}\n` : ''}

RULES:
1. Your repair plan MUST be DIFFERENT from all previous attempts
2. Analyze root cause — do not just retry the same approach
3. If you cannot determine a viable repair, set shouldEscalate=true
4. Assess downstream impact on dependent tasks

OUTPUT FORMAT (respond with JSON only):
\`\`\`json
{
  "hypothesis": "root cause analysis",
  "confidence": 0.0-1.0,
  "repairPlan": {
    "steps": [{"description": "...", "toolHint": "shell|file_write|..."}],
    "estimatedRisk": 0.0-1.0
  },
  "alternatives": [{"plan": "...", "tradeoffs": "..."}],
  "impactAssessment": {"downstreamTasks": ["task IDs"], "riskDelta": -1.0 to 1.0},
  "shouldEscalate": false,
  "escalateReason": "optional"
}
\`\`\``;
    }
    parseOutput(responseText) {
        const json = this.extractJson(responseText);
        return {
            hypothesis: json.hypothesis ?? '',
            confidence: Math.max(0, Math.min(1, json.confidence ?? 0)),
            repairPlan: json.repairPlan ?? { steps: [], estimatedRisk: 0.5 },
            alternatives: json.alternatives ?? [],
            impactAssessment: json.impactAssessment ?? { downstreamTasks: [], riskDelta: 0 },
            shouldEscalate: json.shouldEscalate ?? false,
            escalateReason: json.escalateReason,
        };
    }
    validateOutput(output) {
        if (!output.hypothesis)
            return 'hypothesis is required';
        if (!output.repairPlan || !Array.isArray(output.repairPlan.steps))
            return 'repairPlan.steps must be an array';
        return null;
    }
}
exports.RecoveryAgent = RecoveryAgent;
//# sourceMappingURL=recovery-agent.js.map