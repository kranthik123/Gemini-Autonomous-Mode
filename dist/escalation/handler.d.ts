/**
 * AUTONOMOUS MODE — Escalation Handler
 *
 * All 7 escalation triggers (E1-E7) with display templates.
 */
import { AuditRepository } from '../db/repositories/audit-repo';
export declare enum EscalationTrigger {
    E1_TASK_RETRY_LIMIT = "E1_TASK_RETRY_LIMIT",
    E2_VERIFIER_UNCERTAIN_STREAK = "E2_VERIFIER_UNCERTAIN_STREAK",
    E3_RECOVERY_FAILURES = "E3_RECOVERY_FAILURES",
    E4_UNRESOLVABLE_AMBIGUITY = "E4_UNRESOLVABLE_AMBIGUITY",
    E5_COST_BUDGET_EXCEEDED = "E5_COST_BUDGET_EXCEEDED",
    E6_DESTRUCTIVE_OPERATION = "E6_DESTRUCTIVE_OPERATION",
    E7_SESSION_TIMEOUT = "E7_SESSION_TIMEOUT"
}
export interface EscalationEvent {
    trigger: EscalationTrigger;
    taskId?: string;
    summary: string;
    detail: string;
    options: Array<{
        label: string;
        action: string;
    }>;
}
export declare class EscalationHandler {
    private auditRepo;
    constructor(auditRepo: AuditRepository);
    /**
     * Create an escalation event for a given trigger.
     */
    escalate(trigger: EscalationTrigger, context: {
        taskId?: string;
        description?: string;
        retryCount?: number;
        maxRetries?: number;
        cost?: number;
        budget?: number;
        operation?: string;
        duration?: number;
        maxDuration?: number;
    }): EscalationEvent;
    private buildEvent;
    /**
     * Format an escalation for terminal display.
     */
    formatForDisplay(event: EscalationEvent): string;
}
//# sourceMappingURL=handler.d.ts.map