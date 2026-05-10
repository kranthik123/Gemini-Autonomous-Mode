/**
 * AUTONOMOUS MODE — EXECUTOR Sub-Agent
 *
 * Drives implementation work. Max 3 concurrent.
 * File conflict guard enforced at scheduler level.
 */
import { BaseAgent } from './base-agent';
import { AgentRole, ExecutorInput, ExecutorOutput } from './contracts';
export declare class ExecutorAgent extends BaseAgent<ExecutorInput, ExecutorOutput> {
    readonly role: AgentRole;
    readonly maxRetries = 3;
    buildPrompt(input: ExecutorInput): string;
    parseOutput(responseText: string): ExecutorOutput;
    validateOutput(output: ExecutorOutput): string | null;
}
//# sourceMappingURL=executor.d.ts.map