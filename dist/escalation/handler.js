"use strict";
/**
 * AUTONOMOUS MODE — Escalation Handler
 *
 * All 7 escalation triggers (E1-E7) with display templates.
 */
Object.defineProperty(exports, "__esModule", { value: true });
exports.EscalationHandler = exports.EscalationTrigger = void 0;
var EscalationTrigger;
(function (EscalationTrigger) {
    EscalationTrigger["E1_TASK_RETRY_LIMIT"] = "E1_TASK_RETRY_LIMIT";
    EscalationTrigger["E2_VERIFIER_UNCERTAIN_STREAK"] = "E2_VERIFIER_UNCERTAIN_STREAK";
    EscalationTrigger["E3_RECOVERY_FAILURES"] = "E3_RECOVERY_FAILURES";
    EscalationTrigger["E4_UNRESOLVABLE_AMBIGUITY"] = "E4_UNRESOLVABLE_AMBIGUITY";
    EscalationTrigger["E5_COST_BUDGET_EXCEEDED"] = "E5_COST_BUDGET_EXCEEDED";
    EscalationTrigger["E6_DESTRUCTIVE_OPERATION"] = "E6_DESTRUCTIVE_OPERATION";
    EscalationTrigger["E7_SESSION_TIMEOUT"] = "E7_SESSION_TIMEOUT";
})(EscalationTrigger || (exports.EscalationTrigger = EscalationTrigger = {}));
class EscalationHandler {
    auditRepo;
    constructor(auditRepo) {
        this.auditRepo = auditRepo;
    }
    /**
     * Create an escalation event for a given trigger.
     */
    escalate(trigger, context) {
        const event = this.buildEvent(trigger, context);
        this.auditRepo.log({
            eventType: 'HUMAN_ESCALATION',
            taskId: context.taskId,
            summary: event.summary,
            payload: { trigger, ...context },
        });
        return event;
    }
    buildEvent(trigger, ctx) {
        switch (trigger) {
            case EscalationTrigger.E1_TASK_RETRY_LIMIT:
                return {
                    trigger, taskId: ctx.taskId,
                    summary: `Task exceeded retry limit (${ctx.retryCount}/${ctx.maxRetries})`,
                    detail: `Task "${ctx.description}" has failed ${ctx.retryCount} times. The recovery agent cannot resolve the issue.`,
                    options: [
                        { label: 'Waive task (skip it)', action: 'WAIVE' },
                        { label: 'Increase retry limit', action: 'INCREASE_RETRIES' },
                        { label: 'Provide manual fix guidance', action: 'GUIDE' },
                        { label: 'Abort session', action: 'ABORT' },
                    ],
                };
            case EscalationTrigger.E2_VERIFIER_UNCERTAIN_STREAK:
                return {
                    trigger, taskId: ctx.taskId,
                    summary: `Verifier issued UNCERTAIN verdict repeatedly`,
                    detail: `The adversarial verifier cannot determine correctness for "${ctx.description}".`,
                    options: [
                        { label: 'Accept current state', action: 'ACCEPT' },
                        { label: 'Provide clarification', action: 'CLARIFY' },
                        { label: 'Waive verification', action: 'WAIVE' },
                    ],
                };
            case EscalationTrigger.E3_RECOVERY_FAILURES:
                return {
                    trigger, taskId: ctx.taskId,
                    summary: `Recovery agent failed to produce a viable repair plan`,
                    detail: `Multiple recovery attempts have failed for "${ctx.description}".`,
                    options: [
                        { label: 'Provide manual guidance', action: 'GUIDE' },
                        { label: 'Waive task', action: 'WAIVE' },
                        { label: 'Abort session', action: 'ABORT' },
                    ],
                };
            case EscalationTrigger.E4_UNRESOLVABLE_AMBIGUITY:
                return {
                    trigger,
                    summary: `Unresolvable ambiguity detected`,
                    detail: `The planner has identified ambiguities that cannot be resolved without human input.`,
                    options: [
                        { label: 'Provide clarification', action: 'CLARIFY' },
                        { label: 'Proceed with best guess', action: 'PROCEED' },
                    ],
                };
            case EscalationTrigger.E5_COST_BUDGET_EXCEEDED:
                return {
                    trigger,
                    summary: `Cost budget exceeded ($${ctx.cost?.toFixed(2)} / $${ctx.budget?.toFixed(2)})`,
                    detail: `Estimated session cost has exceeded the configured budget.`,
                    options: [
                        { label: 'Increase budget', action: 'INCREASE_BUDGET' },
                        { label: 'Complete current tasks only', action: 'WRAP_UP' },
                        { label: 'Abort session', action: 'ABORT' },
                    ],
                };
            case EscalationTrigger.E6_DESTRUCTIVE_OPERATION:
                return {
                    trigger, taskId: ctx.taskId,
                    summary: `Destructive operation requires approval: ${ctx.operation}`,
                    detail: `A tool call matching a destructive pattern was blocked.`,
                    options: [
                        { label: 'Approve operation', action: 'APPROVE' },
                        { label: 'Deny operation', action: 'DENY' },
                        { label: 'Modify and approve', action: 'MODIFY' },
                    ],
                };
            case EscalationTrigger.E7_SESSION_TIMEOUT:
                return {
                    trigger,
                    summary: `Session duration limit reached (${ctx.duration}/${ctx.maxDuration} min)`,
                    detail: `The session has been running for longer than the configured maximum.`,
                    options: [
                        { label: 'Extend time', action: 'EXTEND' },
                        { label: 'Pause and save', action: 'PAUSE' },
                        { label: 'Force complete', action: 'FORCE_COMPLETE' },
                    ],
                };
        }
    }
    /**
     * Format an escalation for terminal display.
     */
    formatForDisplay(event) {
        const lines = [
            `\n${'═'.repeat(60)}`,
            `⚠️  HUMAN INPUT REQUIRED`,
            `${'─'.repeat(60)}`,
            `Trigger: ${event.trigger}`,
            event.taskId ? `Task: ${event.taskId}` : '',
            ``,
            event.summary,
            ``,
            event.detail,
            ``,
            `Options:`,
            ...event.options.map((o, i) => `  ${i + 1}. ${o.label}`),
            `${'═'.repeat(60)}`,
        ].filter(Boolean);
        return lines.join('\n');
    }
}
exports.EscalationHandler = EscalationHandler;
//# sourceMappingURL=handler.js.map