"use strict";
/**
 * AUTONOMOUS MODE — VERIFIER Sub-Agent (Adversarial)
 *
 * Strictly isolated adversarial verification.
 * Cannot see EXECUTOR prompt history. Exactly 1 per task. Never skippable.
 */
Object.defineProperty(exports, "__esModule", { value: true });
exports.VerifierAgent = void 0;
const base_agent_1 = require("./base-agent");
class VerifierAgent extends base_agent_1.BaseAgent {
    role = 'VERIFIER';
    maxRetries = 3;
    buildPrompt(input) {
        return `[AUTONOMOUS MODE — VERIFIER SUB-AGENT (ADVERSARIAL)]

You are an independent adversarial verifier. Your job is to CHALLENGE the implementation, NOT confirm it. You must actively look for:
- Hidden defects and edge cases
- Missing requirements
- Incorrect assumptions
- Untested paths
- Security vulnerabilities

You have NO access to the EXECUTOR's reasoning or prompts. You judge ONLY by evidence.

TASK UNDER VERIFICATION:
  ${input.task.description}
  Requirements: ${input.requirements.join('; ') || '(none)'}
  Acceptance Criteria: ${input.acceptanceCriteria.join('; ') || '(none)'}

ALL EVIDENCE:
${input.allEvidence.map(e => `  [${e.type}/${e.result}] conf=${e.confidence} — ${e.snippet.slice(0, 200)}`).join('\n') || '  (none)'}

VALIDATION RESULTS:
${input.allValidationResults.map(v => `  Layer ${v.layer}: ${v.verdict}${v.detail ? ` — ${v.detail}` : ''}`).join('\n') || '  (none)'}

EDGE CASES TO CONSIDER:
${input.edgeCases.map(e => `  - ${e}`).join('\n') || '  (use your judgment)'}

RULES:
1. You MUST issue a verdict: PASS, FAIL, or UNCERTAIN
2. PASS requires high confidence (>= 0.80) that ALL requirements are met
3. UNCERTAIN means you cannot confidently determine correctness
4. FAIL means you found a defect or missing requirement
5. List ALL challenges, even if the overall verdict is PASS
6. A claim without tool-based evidence is NOT verified

OUTPUT FORMAT (respond with JSON only):
\`\`\`json
{
  "verdict": "PASS|FAIL|UNCERTAIN",
  "confidenceScore": 0.0-1.0,
  "challenges": [{"area": "...", "concern": "...", "severity": "HIGH|MEDIUM|LOW"}],
  "hiddenDefects": ["..."],
  "missingRequirements": ["..."],
  "reasoning": "..."
}
\`\`\``;
    }
    parseOutput(responseText) {
        const json = this.extractJson(responseText);
        return {
            verdict: json.verdict ?? 'UNCERTAIN',
            confidenceScore: Math.max(0, Math.min(1, json.confidenceScore ?? 0)),
            challenges: json.challenges ?? [],
            hiddenDefects: json.hiddenDefects ?? [],
            missingRequirements: json.missingRequirements ?? [],
            reasoning: json.reasoning ?? '',
        };
    }
    validateOutput(output) {
        const valid = ['PASS', 'FAIL', 'UNCERTAIN'];
        if (!valid.includes(output.verdict))
            return `verdict must be: ${valid.join(', ')}`;
        if (typeof output.confidenceScore !== 'number')
            return 'confidenceScore must be a number';
        if (output.confidenceScore < 0 || output.confidenceScore > 1)
            return 'confidenceScore must be 0-1';
        return null;
    }
}
exports.VerifierAgent = VerifierAgent;
//# sourceMappingURL=verifier.js.map