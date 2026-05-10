/**
 * AUTONOMOUS MODE — PLANNER Sub-Agent
 *
 * Decomposes objectives into a task graph.
 * Max 1 concurrent. No implementation history access.
 */
import { BaseAgent } from './base-agent';
import { AgentRole, PlannerInput, PlannerOutput } from './contracts';
export declare class PlannerAgent extends BaseAgent<PlannerInput, PlannerOutput> {
    readonly role: AgentRole;
    readonly maxRetries = 3;
    buildPrompt(input: PlannerInput): string;
    parseOutput(responseText: string): PlannerOutput;
    validateOutput(output: PlannerOutput): string | null;
}
//# sourceMappingURL=planner.d.ts.map