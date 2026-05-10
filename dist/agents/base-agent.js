"use strict";
/**
 * AUTONOMOUS MODE — Base Sub-Agent
 *
 * Abstract base class for all 6 sub-agents.
 * Handles prompt construction, output parsing, and retry logic.
 */
Object.defineProperty(exports, "__esModule", { value: true });
exports.BaseAgent = void 0;
/**
 * Abstract base for sub-agent implementations.
 * Sub-agents build a system message (prompt) for injection via BeforeAgent,
 * and parse structured output from the model's response.
 */
class BaseAgent {
    /**
     * Run the sub-agent: build prompt, inject it, parse response.
     * Includes retry logic for schema validation failures.
     */
    buildSystemMessage(input) {
        return this.buildPrompt(input);
    }
    /**
     * Try to parse and validate a response, with up to maxRetries attempts.
     */
    processResponse(responseText) {
        let lastError;
        for (let attempt = 0; attempt <= this.maxRetries; attempt++) {
            try {
                const output = this.parseOutput(responseText);
                const validationError = this.validateOutput(output);
                if (validationError) {
                    lastError = validationError;
                    continue;
                }
                return {
                    success: true,
                    output,
                    rawResponse: responseText,
                    retries: attempt,
                };
            }
            catch (err) {
                lastError = err instanceof Error ? err.message : String(err);
            }
        }
        return {
            success: false,
            rawResponse: responseText,
            error: lastError,
            retries: this.maxRetries,
        };
    }
    /**
     * Extract JSON from a model response.
     * Tries: raw JSON parse, ```json code blocks, { ... } extraction.
     */
    extractJson(text) {
        // Try raw JSON
        try {
            return JSON.parse(text);
        }
        catch { }
        // Try ```json code block
        const jsonBlock = text.match(/```json\s*([\s\S]*?)```/);
        if (jsonBlock) {
            try {
                return JSON.parse(jsonBlock[1].trim());
            }
            catch { }
        }
        // Try extracting the first { ... } object
        const firstBrace = text.indexOf('{');
        const lastBrace = text.lastIndexOf('}');
        if (firstBrace !== -1 && lastBrace > firstBrace) {
            try {
                return JSON.parse(text.slice(firstBrace, lastBrace + 1));
            }
            catch { }
        }
        throw new Error('Could not extract JSON from response');
    }
}
exports.BaseAgent = BaseAgent;
//# sourceMappingURL=base-agent.js.map