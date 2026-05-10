"use strict";
/**
 * AUTONOMOUS MODE — VALIDATOR Sub-Agent
 *
 * Runs validation layers against implementation. Max 5 concurrent.
 */
Object.defineProperty(exports, "__esModule", { value: true });
exports.ValidatorAgent = void 0;
const base_agent_1 = require("./base-agent");
class ValidatorAgent extends base_agent_1.BaseAgent {
    role = 'VALIDATOR';
    maxRetries = 3;
    buildPrompt(input) {
        const checklist = input.validationChecklist
            .map(v => `  Layer ${v.layer}: ${v.name} [${v.required ? 'REQUIRED' : 'OPTIONAL'}] — ${v.method}`)
            .join('\n');
        return `[AUTONOMOUS MODE — VALIDATOR SUB-AGENT]

You are the VALIDATOR. Run each applicable validation layer and report results.

TASK:
  ${input.task.description}
  Files Modified: ${input.filesModified.join(', ') || '(none)'}

EVIDENCE SO FAR:
${input.evidence.map(e => `  [${e.type}/${e.result}] ${e.snippet.slice(0, 150)}`).join('\n') || '  (none)'}

CLAIMS TO VERIFY:
${input.claims.map(c => `  ${c.verified ? '✓' : '?'} ${c.claim}`).join('\n') || '  (none)'}

VALIDATION CHECKLIST:
${checklist}

RULES:
1. Run each validation layer using the specified method (tool calls)
2. REQUIRED layers MUST be evaluated — NEVER skip without HUMAN_CONFIRMATION
3. OPTIONAL layers may be skipped with a reason
4. If a layer is NOT_APPLICABLE (e.g., no tests exist), mark it so
5. Report ALL failures — do not hide or minimize them

OUTPUT FORMAT (respond with JSON only):
\`\`\`json
{
  "layerResults": [
    {"layer": 1, "name": "...", "verdict": "PASS|FAIL|SKIPPED|NOT_APPLICABLE", "detail": "...", "skipReason": "..."}
  ],
  "overallVerdict": "PASS|PARTIAL|FAIL",
  "regressions": [{"file": "...", "description": "..."}],
  "reasoning": "..."
}
\`\`\``;
    }
    parseOutput(responseText) {
        const json = this.extractJson(responseText);
        return {
            layerResults: json.layerResults ?? [],
            overallVerdict: json.overallVerdict ?? 'FAIL',
            regressions: json.regressions ?? [],
            reasoning: json.reasoning ?? '',
        };
    }
    validateOutput(output) {
        if (!Array.isArray(output.layerResults))
            return 'layerResults must be an array';
        const valid = ['PASS', 'PARTIAL', 'FAIL'];
        if (!valid.includes(output.overallVerdict))
            return `overallVerdict must be: ${valid.join(', ')}`;
        return null;
    }
}
exports.ValidatorAgent = ValidatorAgent;
//# sourceMappingURL=validator.js.map