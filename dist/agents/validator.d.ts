/**
 * AUTONOMOUS MODE — VALIDATOR Sub-Agent
 *
 * Runs validation layers against implementation. Max 5 concurrent.
 */
import { BaseAgent } from './base-agent';
import { AgentRole, ValidatorInput, ValidatorOutput } from './contracts';
export declare class ValidatorAgent extends BaseAgent<ValidatorInput, ValidatorOutput> {
    readonly role: AgentRole;
    readonly maxRetries = 3;
    buildPrompt(input: ValidatorInput): string;
    parseOutput(responseText: string): ValidatorOutput;
    validateOutput(output: ValidatorOutput): string | null;
}
//# sourceMappingURL=validator.d.ts.map