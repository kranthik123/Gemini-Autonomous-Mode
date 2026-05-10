/**
 * AUTONOMOUS MODE — RECOVERY AGENT Sub-Agent
 *
 * Root cause analysis and repair planning for failed tasks.
 * Rejects duplicate repair plans. Escalates after 3 failures.
 */
import { BaseAgent } from './base-agent';
import { AgentRole, RecoveryInput, RecoveryOutput } from './contracts';
export declare class RecoveryAgent extends BaseAgent<RecoveryInput, RecoveryOutput> {
    readonly role: AgentRole;
    readonly maxRetries = 3;
    buildPrompt(input: RecoveryInput): string;
    parseOutput(responseText: string): RecoveryOutput;
    validateOutput(output: RecoveryOutput): string | null;
}
//# sourceMappingURL=recovery-agent.d.ts.map