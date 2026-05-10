/**
 * AUTONOMOUS MODE — VERIFIER Sub-Agent (Adversarial)
 *
 * Strictly isolated adversarial verification.
 * Cannot see EXECUTOR prompt history. Exactly 1 per task. Never skippable.
 */
import { BaseAgent } from './base-agent';
import { AgentRole, VerifierInput, VerifierOutput } from './contracts';
export declare class VerifierAgent extends BaseAgent<VerifierInput, VerifierOutput> {
    readonly role: AgentRole;
    readonly maxRetries = 3;
    buildPrompt(input: VerifierInput): string;
    parseOutput(responseText: string): VerifierOutput;
    validateOutput(output: VerifierOutput): string | null;
}
//# sourceMappingURL=verifier.d.ts.map