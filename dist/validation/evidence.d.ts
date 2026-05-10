/**
 * AUTONOMOUS MODE — Evidence Utilities
 *
 * Evidence type taxonomy and creation helpers.
 * Anti-hallucination enforcement: evidence only from actual tool results.
 */
import { EvidenceType, SourceAgent, ParsedResult } from '../db/repositories/evidence-repo';
/**
 * Classify a tool name into an evidence type.
 */
export declare function classifyToolEvidence(toolName: string): EvidenceType;
/**
 * Parse a tool result's exit code or content into a parsed result.
 */
export declare function parseToolResult(params: {
    exitCode?: number;
    stdout?: string;
    stderr?: string;
    toolName: string;
}): ParsedResult;
/**
 * Anti-hallucination guard.
 * Rejects evidence that does not originate from a real tool execution.
 */
export declare function validateEvidenceOrigin(params: {
    evidenceType: EvidenceType;
    sourceAgent: SourceAgent;
    sourceTool?: string;
}): {
    valid: boolean;
    reason?: string;
};
//# sourceMappingURL=evidence.d.ts.map