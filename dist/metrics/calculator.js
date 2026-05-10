"use strict";
/**
 * AUTONOMOUS MODE — Metrics Calculator
 *
 * Computes all 10 completion metrics from the task graph and evidence.
 */
Object.defineProperty(exports, "__esModule", { value: true });
exports.MetricsCalculator = void 0;
class MetricsCalculator {
    taskRepo;
    validationRepo;
    config;
    constructor(taskRepo, validationRepo, config) {
        this.taskRepo = taskRepo;
        this.validationRepo = validationRepo;
        this.config = config;
    }
    /**
     * Calculate all 10 completion metrics for a session.
     */
    calculate(sessionId) {
        const tasks = this.taskRepo.getTasksBySession(sessionId);
        if (tasks.length === 0)
            return this.emptySnapshot();
        const total = tasks.length;
        const completed = tasks.filter(t => t.execution_state === 'COMPLETE' || t.execution_state === 'WAIVED').length;
        const verified = tasks.filter(t => t.execution_state === 'VERIFIED' || t.execution_state === 'COMPLETE').length;
        const validated = tasks.filter(t => ['VERIFIED', 'COMPLETE', 'VERIFYING'].includes(t.execution_state)).length;
        // 1. Execution %: tasks that have reached at least VALIDATING
        const executed = tasks.filter(t => !['UNDISCOVERED', 'DISCOVERED', 'ANALYZING', 'PLANNED', 'READY', 'BLOCKED'].includes(t.execution_state)).length;
        const executionPct = (executed / total) * 100;
        // 2. Validation %: tasks that passed validation
        const validationPct = (validated / total) * 100;
        // 3. Verification %: tasks that passed verification
        const verificationPct = (verified / total) * 100;
        // 4. Dependency %: resolved dependencies / total dependencies
        const dependencyPct = this.calcDependencyPct(tasks);
        // 5. Confidence-Weighted %: Σ(task.confidence * task.completion_weight) / total
        const confidenceWeightedPct = this.calcConfidenceWeightedPct(tasks, total);
        // 6. Risk-Adjusted %: completed adjusted by risk
        const riskAdjustedPct = this.calcRiskAdjustedPct(tasks, total);
        // 7. Convergence Stability %
        const convergenceStabilityPct = this.calcConvergenceStabilityPct(tasks);
        // 8. Requirement Coverage %
        const requirementCoveragePct = this.calcRequirementCoveragePct(tasks);
        // 9. Edge Case Coverage %
        const edgeCaseCoveragePct = this.calcEdgeCaseCoveragePct(tasks, sessionId);
        // 10. Recovery Readiness %
        const recoveryReadinessPct = this.calcRecoveryReadinessPct(tasks);
        return {
            executionPct: Math.min(100, executionPct),
            validationPct: Math.min(100, validationPct),
            verificationPct: Math.min(100, verificationPct),
            dependencyPct: Math.min(100, dependencyPct),
            confidenceWeightedPct: Math.min(100, confidenceWeightedPct),
            riskAdjustedPct: Math.min(100, riskAdjustedPct),
            convergenceStabilityPct: Math.min(100, convergenceStabilityPct),
            requirementCoveragePct: Math.min(100, requirementCoveragePct),
            edgeCaseCoveragePct: Math.min(100, edgeCaseCoveragePct),
            recoveryReadinessPct: Math.min(100, recoveryReadinessPct),
        };
    }
    calcDependencyPct(tasks) {
        let totalDeps = 0, resolvedDeps = 0;
        for (const task of tasks) {
            const deps = this.taskRepo.getDependencies(task.task_id);
            totalDeps += deps.length;
            resolvedDeps += deps.filter(d => d.resolved).length;
        }
        return totalDeps === 0 ? 100 : (resolvedDeps / totalDeps) * 100;
    }
    calcConfidenceWeightedPct(tasks, total) {
        const sum = tasks.reduce((acc, t) => {
            const weight = t.execution_state === 'COMPLETE' ? 1.0 : t.execution_state === 'VERIFIED' ? 0.9 : 0;
            return acc + (t.confidence_score * weight);
        }, 0);
        return (sum / total) * 100;
    }
    calcRiskAdjustedPct(tasks, total) {
        const sum = tasks.reduce((acc, t) => {
            if (t.execution_state !== 'COMPLETE' && t.execution_state !== 'WAIVED')
                return acc;
            return acc + (1 - t.risk_score);
        }, 0);
        return (sum / total) * 100;
    }
    calcConvergenceStabilityPct(tasks) {
        const stableOrClosed = tasks.filter(t => t.convergence_status === 'STABLE' || t.convergence_status === 'CLOSED').length;
        return tasks.length === 0 ? 0 : (stableOrClosed / tasks.length) * 100;
    }
    calcRequirementCoveragePct(tasks) {
        let totalReqs = 0, coveredReqs = 0;
        for (const task of tasks) {
            const reqs = JSON.parse(task.requirements || '[]');
            totalReqs += reqs.length;
            if (['VERIFIED', 'COMPLETE'].includes(task.execution_state)) {
                coveredReqs += reqs.length;
            }
        }
        return totalReqs === 0 ? 100 : (coveredReqs / totalReqs) * 100;
    }
    calcEdgeCaseCoveragePct(tasks, sessionId) {
        let covered = 0;
        for (const task of tasks) {
            if (['VERIFIED', 'COMPLETE'].includes(task.execution_state)) {
                const validSummary = this.validationRepo.getSummary(task.task_id);
                // Layer 12 is Edge Case Coverage
                const layer12 = this.validationRepo.getLatestByLayer(task.task_id, 12);
                if (layer12 && (layer12.verdict === 'PASS' || layer12.verdict === 'NOT_APPLICABLE')) {
                    covered++;
                }
            }
        }
        return tasks.length === 0 ? 100 : (covered / tasks.length) * 100;
    }
    calcRecoveryReadinessPct(tasks) {
        const failed = tasks.filter(t => t.execution_state === 'FAILED');
        if (failed.length === 0)
            return 100;
        const recovering = tasks.filter(t => t.execution_state === 'REPAIRING').length;
        return ((failed.length - (failed.length - recovering)) / failed.length) * 100;
    }
    emptySnapshot() {
        return {
            executionPct: 0, validationPct: 0, verificationPct: 0,
            dependencyPct: 0, confidenceWeightedPct: 0, riskAdjustedPct: 0,
            convergenceStabilityPct: 0, requirementCoveragePct: 0,
            edgeCaseCoveragePct: 0, recoveryReadinessPct: 0,
        };
    }
}
exports.MetricsCalculator = MetricsCalculator;
//# sourceMappingURL=calculator.js.map