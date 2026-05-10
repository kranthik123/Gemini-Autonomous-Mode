"use strict";
/**
 * AUTONOMOUS MODE — PLANNER Sub-Agent
 *
 * Decomposes objectives into a task graph.
 * Max 1 concurrent. No implementation history access.
 */
Object.defineProperty(exports, "__esModule", { value: true });
exports.PlannerAgent = void 0;
const base_agent_1 = require("./base-agent");
class PlannerAgent extends base_agent_1.BaseAgent {
    role = 'PLANNER';
    maxRetries = 3;
    buildPrompt(input) {
        return `[AUTONOMOUS MODE — PLANNER SUB-AGENT]

You are the PLANNER. Your role is to decompose the objective into a directed acyclic graph (DAG) of concrete, verifiable tasks.

OBJECTIVE:
${input.objective}

EXISTING TASK GRAPH:
${input.existingTaskGraph.length > 0
            ? input.existingTaskGraph.map(t => `  [${t.state}] ${t.taskId.slice(0, 8)}: ${t.description}`).join('\n')
            : '  (empty — initial decomposition)'}

CONSTRAINTS:
${input.constraints.map(c => `  - ${c}`).join('\n') || '  (none)'}

KNOWN UNKNOWNS:
${input.unknowns.map(u => `  - ${u}`).join('\n') || '  (none)'}

RULES:
1. Each task MUST be independently verifiable
2. Each task MUST have clear acceptance criteria
3. Tasks MUST NOT overlap in scope
4. Identify all dependencies between tasks
5. Flag any ambiguities you cannot resolve
6. Infer implicit requirements from the objective
7. Maximum task depth: ${input.maxTaskDepth} levels

OUTPUT FORMAT (respond with JSON only):
\`\`\`json
{
  "newTasks": [
    {
      "description": "...",
      "parentTaskId": "optional parent ID",
      "dependsOn": ["task IDs this depends on"],
      "requirements": ["requirement 1", "requirement 2"],
      "acceptanceCriteria": ["criterion 1", "criterion 2"],
      "targetFiles": ["file paths this task will modify"],
      "riskScore": 0.0-1.0
    }
  ],
  "ambiguities": ["things that are unclear"],
  "inferredRequirements": ["requirements not stated but implied"],
  "executionOrder": ["suggested order of task IDs"],
  "reasoning": "explanation of decomposition strategy"
}
\`\`\``;
    }
    parseOutput(responseText) {
        const json = this.extractJson(responseText);
        return {
            newTasks: json.newTasks ?? [],
            ambiguities: json.ambiguities ?? [],
            inferredRequirements: json.inferredRequirements ?? [],
            executionOrder: json.executionOrder ?? [],
            reasoning: json.reasoning ?? '',
        };
    }
    validateOutput(output) {
        if (!Array.isArray(output.newTasks))
            return 'newTasks must be an array';
        if (output.newTasks.length === 0)
            return 'newTasks must not be empty';
        for (const task of output.newTasks) {
            if (!task.description)
                return 'Each task must have a description';
            if (!Array.isArray(task.acceptanceCriteria) || task.acceptanceCriteria.length === 0) {
                return `Task "${task.description}" must have at least one acceptance criterion`;
            }
        }
        return null;
    }
}
exports.PlannerAgent = PlannerAgent;
//# sourceMappingURL=planner.js.map