/**
 * AUTONOMOUS MODE — Final Session Report Generator
 *
 * Generates the 9-section final report when a session completes.
 */
import { SessionRepository } from '../db/repositories/session-repo';
import { TaskRepository } from '../db/repositories/task-repo';
import { EvidenceRepository } from '../db/repositories/evidence-repo';
import { ValidationRepository } from '../db/repositories/validation-repo';
import { MetricsRepository } from '../db/repositories/metrics-repo';
import { AuditRepository } from '../db/repositories/audit-repo';
export declare class FinalReportGenerator {
    private sessionRepo;
    private taskRepo;
    private evidenceRepo;
    private validationRepo;
    private metricsRepo;
    private auditRepo;
    constructor(sessionRepo: SessionRepository, taskRepo: TaskRepository, evidenceRepo: EvidenceRepository, validationRepo: ValidationRepository, metricsRepo: MetricsRepository, auditRepo: AuditRepository);
    generate(sessionId: string): string;
    private sectionHeader;
    private sectionTaskGraph;
    private sectionValidation;
    private sectionVerification;
    private sectionMetrics;
    private sectionRecovery;
    private sectionResources;
    private sectionOpenItems;
    private sectionCompletionChecklist;
}
//# sourceMappingURL=final-report.d.ts.map