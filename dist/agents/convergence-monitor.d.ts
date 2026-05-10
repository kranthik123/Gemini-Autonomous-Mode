/**
 * AUTONOMOUS MODE — CONVERGENCE MONITOR Sub-Agent
 *
 * Evaluates overall session convergence. Timer-driven, max 1 concurrent.
 */
import { BaseAgent } from './base-agent';
import { AgentRole, ConvergenceInput, ConvergenceOutput } from './contracts';
export declare class ConvergenceMonitorAgent extends BaseAgent<ConvergenceInput, ConvergenceOutput> {
    readonly role: AgentRole;
    readonly maxRetries = 2;
    buildPrompt(input: ConvergenceInput): string;
    parseOutput(responseText: string): ConvergenceOutput;
    validateOutput(output: ConvergenceOutput): string | null;
}
//# sourceMappingURL=convergence-monitor.d.ts.map