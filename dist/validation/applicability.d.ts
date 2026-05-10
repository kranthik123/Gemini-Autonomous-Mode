/**
 * AUTONOMOUS MODE — Validation Applicability
 *
 * Determines which validation layers apply to a given task.
 */
export interface ApplicabilityResult {
    layer: number;
    name: string;
    applicable: boolean;
    reason: string;
    required: boolean;
}
/**
 * Determine which validation layers are applicable for a task.
 */
export declare function determineApplicableLayers(params: {
    filesModified: string[];
    hasTests: boolean;
    hasIntegrationTests: boolean;
    hasTypedLanguage: boolean;
    hasPublicApi: boolean;
    hasConfigFiles: boolean;
    hasDependencyChanges: boolean;
    hasPerformanceCritical: boolean;
    hasSecuritySensitive: boolean;
}): ApplicabilityResult[];
//# sourceMappingURL=applicability.d.ts.map