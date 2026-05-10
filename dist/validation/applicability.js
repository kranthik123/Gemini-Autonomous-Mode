"use strict";
/**
 * AUTONOMOUS MODE — Validation Applicability
 *
 * Determines which validation layers apply to a given task.
 */
Object.defineProperty(exports, "__esModule", { value: true });
exports.determineApplicableLayers = determineApplicableLayers;
const layer_registry_1 = require("./layer-registry");
/**
 * Determine which validation layers are applicable for a task.
 */
function determineApplicableLayers(params) {
    return layer_registry_1.VALIDATION_LAYERS.map(layer => {
        const applicable = isLayerApplicable(layer, params);
        return {
            layer: layer.layer,
            name: layer.name,
            applicable: applicable.applicable,
            reason: applicable.reason,
            required: layer.classification === 'REQUIRED',
        };
    });
}
function isLayerApplicable(layer, ctx) {
    const hasCode = ctx.filesModified.some(f => /\.(ts|js|py|java|go|rs|c|cpp|cs|rb|swift|kt)$/i.test(f));
    switch (layer.layer) {
        case 1: // Syntax
            return { applicable: hasCode, reason: hasCode ? 'Code files modified' : 'No code files modified' };
        case 2: // Type Checking
            return { applicable: ctx.hasTypedLanguage && hasCode, reason: ctx.hasTypedLanguage ? 'Typed language' : 'No typed language' };
        case 3: // Lint
            return { applicable: hasCode, reason: hasCode ? 'Code files modified' : 'No code' };
        case 4: // Build
            return { applicable: ctx.filesModified.length > 0, reason: 'Files modified' };
        case 5: // Unit Tests
            return { applicable: ctx.hasTests, reason: ctx.hasTests ? 'Tests exist' : 'No tests found' };
        case 6: // Integration Tests
            return { applicable: ctx.hasIntegrationTests, reason: ctx.hasIntegrationTests ? 'Integration tests exist' : 'No integration tests' };
        case 7: // File Existence
            return { applicable: true, reason: 'Always applicable' };
        case 8: // Content Verification
            return { applicable: ctx.filesModified.length > 0, reason: 'Files were modified' };
        case 9: // Dependency Resolution
            return { applicable: ctx.hasDependencyChanges, reason: ctx.hasDependencyChanges ? 'Dependencies changed' : 'No dependency changes' };
        case 10: // Regression
            return { applicable: hasCode, reason: hasCode ? 'Code modified' : 'No code' };
        case 11: // Requirement Coverage
            return { applicable: true, reason: 'Always applicable' };
        case 12: // Edge Cases
            return { applicable: hasCode, reason: hasCode ? 'Code with logic' : 'No code' };
        case 13: // Error Handling
            return { applicable: hasCode, reason: hasCode ? 'Code modified' : 'No code' };
        case 14: // Security
            return { applicable: ctx.hasSecuritySensitive, reason: ctx.hasSecuritySensitive ? 'Security-sensitive code' : 'Not security-sensitive' };
        case 15: // Performance
            return { applicable: ctx.hasPerformanceCritical, reason: ctx.hasPerformanceCritical ? 'Performance-critical' : 'Not performance-critical' };
        case 16: // Documentation
            return { applicable: ctx.hasPublicApi, reason: ctx.hasPublicApi ? 'Public API modified' : 'No public API' };
        case 17: // Code Style
            return { applicable: hasCode, reason: hasCode ? 'Code modified' : 'No code' };
        case 18: // API Compatibility
            return { applicable: ctx.hasPublicApi, reason: ctx.hasPublicApi ? 'Public API' : 'No public API' };
        case 19: // Config Validation
            return { applicable: ctx.hasConfigFiles, reason: ctx.hasConfigFiles ? 'Config files modified' : 'No config' };
        case 20: // Acceptance Criteria
            return { applicable: true, reason: 'Always applicable' };
        default:
            return { applicable: false, reason: 'Unknown layer' };
    }
}
//# sourceMappingURL=applicability.js.map