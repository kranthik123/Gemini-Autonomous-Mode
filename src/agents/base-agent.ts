/**
 * AUTONOMOUS MODE — Base Sub-Agent
 *
 * Abstract base class for all 6 sub-agents.
 * Handles prompt construction, output parsing, and retry logic.
 */

import { AgentRole } from './contracts';

export interface SubAgentResult<T> {
  success: boolean;
  output?: T;
  rawResponse?: string;
  error?: string;
  retries: number;
}

/**
 * Abstract base for sub-agent implementations.
 * Sub-agents build a system message (prompt) for injection via BeforeAgent,
 * and parse structured output from the model's response.
 */
export abstract class BaseAgent<TInput, TOutput> {
  abstract readonly role: AgentRole;
  abstract readonly maxRetries: number;

  /**
   * Build the system message prompt for this sub-agent's turn.
   */
  abstract buildPrompt(input: TInput): string;

  /**
   * Parse the model's response text into the structured output type.
   * Should extract JSON from the response (between ```json markers or raw).
   */
  abstract parseOutput(responseText: string): TOutput;

  /**
   * Validate that the parsed output conforms to the contract schema.
   * Returns an error message if invalid, or null if valid.
   */
  abstract validateOutput(output: TOutput): string | null;

  /**
   * Run the sub-agent: build prompt, inject it, parse response.
   * Includes retry logic for schema validation failures.
   */
  buildSystemMessage(input: TInput): string {
    return this.buildPrompt(input);
  }

  /**
   * Try to parse and validate a response, with up to maxRetries attempts.
   */
  processResponse(responseText: string): SubAgentResult<TOutput> {
    let lastError: string | undefined;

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
      } catch (err) {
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
  protected extractJson(text: string): unknown {
    // Try raw JSON
    try { return JSON.parse(text); } catch {}

    // Try ```json code block
    const jsonBlock = text.match(/```json\s*([\s\S]*?)```/);
    if (jsonBlock) {
      try { return JSON.parse(jsonBlock[1].trim()); } catch {}
    }

    // Try extracting the first { ... } object
    const firstBrace = text.indexOf('{');
    const lastBrace = text.lastIndexOf('}');
    if (firstBrace !== -1 && lastBrace > firstBrace) {
      try { return JSON.parse(text.slice(firstBrace, lastBrace + 1)); } catch {}
    }

    throw new Error('Could not extract JSON from response');
  }
}
