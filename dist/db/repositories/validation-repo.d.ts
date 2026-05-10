/**
 * AUTONOMOUS MODE — Validation Results Repository
 *
 * CRUD for validation_results table.
 * Records per-layer validation verdicts for each task.
 */
import Database from 'better-sqlite3';
export type ValidationVerdict = 'PASS' | 'FAIL' | 'SKIPPED' | 'NOT_APPLICABLE';
export interface ValidationResultRow {
    result_id: string;
    task_id: string;
    evidence_id: string;
    validation_layer: number;
    layer_name: string;
    verdict: ValidationVerdict;
    skip_reason: string | null;
    failure_detail: string | null;
    ran_at: string;
}
export declare class ValidationRepository {
    private db;
    constructor(db: Database.Database);
    create(params: {
        taskId: string;
        evidenceId: string;
        validationLayer: number;
        layerName: string;
        verdict: ValidationVerdict;
        skipReason?: string;
        failureDetail?: string;
    }): ValidationResultRow;
    getByTask(taskId: string): ValidationResultRow[];
    getByLayer(taskId: string, layer: number): ValidationResultRow[];
    getLatestByLayer(taskId: string, layer: number): ValidationResultRow | undefined;
    /**
     * Check if all required layers passed for a task.
     */
    allRequiredLayersPassed(taskId: string, requiredLayers: number[]): boolean;
    /**
     * Get a summary of validation results for display.
     */
    getSummary(taskId: string): {
        total: number;
        passed: number;
        failed: number;
        skipped: number;
        notApplicable: number;
    };
    /**
     * Get all failed validations for a task (used by recovery engine).
     */
    getFailures(taskId: string): ValidationResultRow[];
    /**
     * Clear all validation results for a task (used when re-running after repair).
     */
    clearForTask(taskId: string): void;
}
//# sourceMappingURL=validation-repo.d.ts.map