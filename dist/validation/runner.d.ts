/**
 * AUTONOMOUS MODE — Validation Runner
 *
 * Executes applicable validation layers and records results.
 */
import { ValidationRepository } from '../db/repositories/validation-repo';
import { EvidenceRepository } from '../db/repositories/evidence-repo';
import { ApplicabilityResult } from './applicability';
export interface ValidationRunResult {
    taskId: string;
    totalLayers: number;
    passed: number;
    failed: number;
    skipped: number;
    notApplicable: number;
    overallVerdict: 'PASS' | 'PARTIAL' | 'FAIL';
}
export declare class ValidationRunner {
    private validationRepo;
    private evidenceRepo;
    constructor(validationRepo: ValidationRepository, evidenceRepo: EvidenceRepository);
    /**
     * Record validation results from a VALIDATOR sub-agent's output.
     * The actual validation is performed by the VALIDATOR agent via tools;
     * this method records the structured results in the database.
     */
    recordResults(taskId: string, sessionId: string, applicability: ApplicabilityResult[], layerResults: Array<{
        layer: number;
        name: string;
        verdict: 'PASS' | 'FAIL' | 'SKIPPED' | 'NOT_APPLICABLE';
        detail?: string;
        skipReason?: string;
    }>): ValidationRunResult;
}
//# sourceMappingURL=runner.d.ts.map