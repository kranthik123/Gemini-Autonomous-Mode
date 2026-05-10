"use strict";
/**
 * AUTONOMOUS MODE — Validation Runner
 *
 * Executes applicable validation layers and records results.
 */
Object.defineProperty(exports, "__esModule", { value: true });
exports.ValidationRunner = void 0;
class ValidationRunner {
    validationRepo;
    evidenceRepo;
    constructor(validationRepo, evidenceRepo) {
        this.validationRepo = validationRepo;
        this.evidenceRepo = evidenceRepo;
    }
    /**
     * Record validation results from a VALIDATOR sub-agent's output.
     * The actual validation is performed by the VALIDATOR agent via tools;
     * this method records the structured results in the database.
     */
    recordResults(taskId, sessionId, applicability, layerResults) {
        let passed = 0, failed = 0, skipped = 0, notApplicable = 0;
        for (const result of layerResults) {
            // Create evidence record for the validation result
            const evidence = this.evidenceRepo.create({
                taskId,
                sessionId,
                evidenceType: 'VALIDATOR_VERDICT',
                sourceAgent: 'VALIDATOR',
                rawOutput: JSON.stringify(result),
                parsedResult: result.verdict === 'PASS' ? 'PASS'
                    : result.verdict === 'FAIL' ? 'FAIL'
                        : 'INFO',
                confidence: result.verdict === 'PASS' ? 0.9 : result.verdict === 'FAIL' ? 0.9 : 0.5,
                reproducible: true,
                metadata: { layer: result.layer, name: result.name },
            });
            // Create validation result record
            this.validationRepo.create({
                taskId,
                evidenceId: evidence.evidence_id,
                validationLayer: result.layer,
                layerName: result.name,
                verdict: result.verdict,
                skipReason: result.skipReason,
                failureDetail: result.detail,
            });
            switch (result.verdict) {
                case 'PASS':
                    passed++;
                    break;
                case 'FAIL':
                    failed++;
                    break;
                case 'SKIPPED':
                    skipped++;
                    break;
                case 'NOT_APPLICABLE':
                    notApplicable++;
                    break;
            }
        }
        const overallVerdict = failed > 0 ? 'FAIL'
            : passed > 0 && skipped > 0 ? 'PARTIAL'
                : 'PASS';
        return {
            taskId,
            totalLayers: layerResults.length,
            passed,
            failed,
            skipped,
            notApplicable,
            overallVerdict,
        };
    }
}
exports.ValidationRunner = ValidationRunner;
//# sourceMappingURL=runner.js.map