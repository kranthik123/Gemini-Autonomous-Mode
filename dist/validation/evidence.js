"use strict";
/**
 * AUTONOMOUS MODE — Evidence Utilities
 *
 * Evidence type taxonomy and creation helpers.
 * Anti-hallucination enforcement: evidence only from actual tool results.
 */
Object.defineProperty(exports, "__esModule", { value: true });
exports.classifyToolEvidence = classifyToolEvidence;
exports.parseToolResult = parseToolResult;
exports.validateEvidenceOrigin = validateEvidenceOrigin;
/**
 * Classify a tool name into an evidence type.
 */
function classifyToolEvidence(toolName) {
    const name = toolName.toLowerCase();
    if (name.includes('shell') || name.includes('run_command') || name.includes('exec')) {
        return 'SHELL_EXIT_CODE';
    }
    if (name.includes('write') || name.includes('create_file') || name.includes('edit')) {
        return 'FILE_WRITE_CONFIRM';
    }
    if (name.includes('read') || name.includes('view') || name.includes('cat')) {
        return 'FILE_READ_CONTENT';
    }
    if (name.includes('test') || name.includes('jest') || name.includes('pytest')) {
        return 'TEST_RESULT';
    }
    if (name.includes('lint') || name.includes('eslint') || name.includes('tsc')) {
        return 'STATIC_ANALYSIS';
    }
    if (name.includes('build') || name.includes('compile')) {
        return 'BUILD_RESULT';
    }
    return 'SHELL_STDOUT';
}
/**
 * Parse a tool result's exit code or content into a parsed result.
 */
function parseToolResult(params) {
    // Exit code based
    if (params.exitCode !== undefined) {
        return params.exitCode === 0 ? 'PASS' : 'FAIL';
    }
    // Content-based heuristics
    const combined = `${params.stdout ?? ''} ${params.stderr ?? ''}`.toLowerCase();
    if (combined.includes('error') || combined.includes('failed') || combined.includes('failure')) {
        return 'FAIL';
    }
    if (combined.includes('success') || combined.includes('passed') || combined.includes('ok')) {
        return 'PASS';
    }
    return 'INFO';
}
/**
 * Anti-hallucination guard.
 * Rejects evidence that does not originate from a real tool execution.
 */
function validateEvidenceOrigin(params) {
    // Tool-based evidence MUST have a source tool
    const toolBased = [
        'SHELL_EXIT_CODE', 'SHELL_STDOUT', 'SHELL_STDERR',
        'FILE_WRITE_CONFIRM', 'FILE_READ_CONTENT',
        'TEST_RESULT', 'STATIC_ANALYSIS', 'BUILD_RESULT', 'RUNTIME_LOG',
    ];
    if (toolBased.includes(params.evidenceType) && !params.sourceTool) {
        return {
            valid: false,
            reason: `Evidence type ${params.evidenceType} requires a source tool. Claims are not evidence.`,
        };
    }
    // Agent verdicts can only come from their respective agents
    if (params.evidenceType === 'VERIFIER_VERDICT' && params.sourceAgent !== 'VERIFIER') {
        return { valid: false, reason: 'VERIFIER_VERDICT can only come from VERIFIER agent' };
    }
    if (params.evidenceType === 'VALIDATOR_VERDICT' && params.sourceAgent !== 'VALIDATOR') {
        return { valid: false, reason: 'VALIDATOR_VERDICT can only come from VALIDATOR agent' };
    }
    return { valid: true };
}
//# sourceMappingURL=evidence.js.map