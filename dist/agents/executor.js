"use strict";
/**
 * AUTONOMOUS MODE — EXECUTOR Sub-Agent
 *
 * Drives implementation work. Max 3 concurrent.
 * File conflict guard enforced at scheduler level.
 */
Object.defineProperty(exports, "__esModule", { value: true });
exports.ExecutorAgent = void 0;
const base_agent_1 = require("./base-agent");
class ExecutorAgent extends base_agent_1.BaseAgent {
    role = 'EXECUTOR';
    maxRetries = 3;
    buildPrompt(input) {
        return `[AUTONOMOUS MODE — EXECUTOR SUB-AGENT]

You are the EXECUTOR. Implement the assigned task using available tools.

TASK:
  ID: ${input.task.taskId.slice(0, 8)}
  Description: ${input.task.description}
  Requirements: ${input.task.requirements.join('; ') || '(none specified)'}
  Acceptance Criteria: ${input.task.acceptanceCriteria.join('; ') || '(none specified)'}
  Target Files: ${input.task.targetFiles.join(', ') || '(not specified)'}

${input.parentContext ? `PARENT CONTEXT:\n  ${input.parentContext}\n` : ''}
${input.dependencyOutputs.length > 0 ? `DEPENDENCY OUTPUTS:\n${input.dependencyOutputs.map(e => `  [${e.type}] ${e.snippet.slice(0, 200)}`).join('\n')}\n` : ''}
INSTRUCTIONS:
${input.instructions}

CONSTRAINTS:
${input.constraints.map(c => `  - ${c}`).join('\n') || '  (none)'}

RULES:
1. Use tools to implement — do NOT just describe what you would do
2. Every claim MUST be backed by tool evidence (a file you wrote, a command you ran)
3. If you discover new subtasks, list them but do NOT implement them
4. Stay within scope — implement ONLY this task

OUTPUT FORMAT (respond with JSON only):
\`\`\`json
{
  "actionsTaken": ["action 1", "action 2"],
  "filesModified": ["path/to/file1", "path/to/file2"],
  "claims": [{"claim": "...", "evidenceType": "SHELL_EXIT_CODE|FILE_WRITE_CONFIRM|...", "verified": true}],
  "newSubtasks": [{"description": "...", "reason": "..."}],
  "blockers": [],
  "status": "DONE|PARTIAL|BLOCKED|FAILED",
  "failureReason": "optional"
}
\`\`\``;
    }
    parseOutput(responseText) {
        const json = this.extractJson(responseText);
        return {
            actionsTaken: json.actionsTaken ?? [],
            filesModified: json.filesModified ?? [],
            claims: json.claims ?? [],
            newSubtasks: json.newSubtasks ?? [],
            blockers: json.blockers ?? [],
            status: json.status ?? 'PARTIAL',
            failureReason: json.failureReason,
        };
    }
    validateOutput(output) {
        const valid = ['DONE', 'PARTIAL', 'BLOCKED', 'FAILED'];
        if (!valid.includes(output.status))
            return `status must be one of: ${valid.join(', ')}`;
        if (!Array.isArray(output.actionsTaken))
            return 'actionsTaken must be an array';
        return null;
    }
}
exports.ExecutorAgent = ExecutorAgent;
//# sourceMappingURL=executor.js.map