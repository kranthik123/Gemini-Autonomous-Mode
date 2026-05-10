/**
 * AUTONOMOUS MODE — Final Session Report Generator
 *
 * Generates the 9-section final report when a session completes.
 */

import { SessionRepository, SessionRow } from '../db/repositories/session-repo';
import { TaskRepository, TaskNodeRow } from '../db/repositories/task-repo';
import { EvidenceRepository } from '../db/repositories/evidence-repo';
import { ValidationRepository } from '../db/repositories/validation-repo';
import { MetricsRepository, MetricsRow } from '../db/repositories/metrics-repo';
import { AuditRepository } from '../db/repositories/audit-repo';

export class FinalReportGenerator {
  constructor(
    private sessionRepo: SessionRepository,
    private taskRepo: TaskRepository,
    private evidenceRepo: EvidenceRepository,
    private validationRepo: ValidationRepository,
    private metricsRepo: MetricsRepository,
    private auditRepo: AuditRepository
  ) {}

  generate(sessionId: string): string {
    const session = this.sessionRepo.get(sessionId);
    if (!session) return 'ERROR: Session not found';

    const tasks = this.taskRepo.getTasksBySession(sessionId);
    const metrics = this.metricsRepo.getLatest(sessionId);
    const auditLog = this.auditRepo.getAll();

    const sections = [
      this.sectionHeader(session),
      this.sectionTaskGraph(tasks),
      this.sectionValidation(tasks),
      this.sectionVerification(tasks),
      this.sectionMetrics(metrics),
      this.sectionRecovery(tasks, auditLog),
      this.sectionResources(session),
      this.sectionOpenItems(tasks),
      this.sectionCompletionChecklist(tasks, metrics),
    ];

    return sections.join('\n\n');
  }

  private sectionHeader(session: SessionRow): string {
    const duration = (new Date().getTime() - new Date(session.created_at).getTime()) / 60000;
    return `═══════════════════════════════════════════════════════
  AUTONOMOUS MODE — FINAL SESSION REPORT
═══════════════════════════════════════════════════════
  Session ID: ${session.session_id}
  Status: ${session.status}
  Convergence: ${session.convergence_state}
  Duration: ${duration.toFixed(0)} minutes
  Started: ${session.created_at}
  Objective: ${session.raw_objective.slice(0, 200) || '(not captured)'}`;
  }

  private sectionTaskGraph(tasks: TaskNodeRow[]): string {
    const counts: Record<string, number> = {};
    for (const t of tasks) {
      counts[t.execution_state] = (counts[t.execution_state] ?? 0) + 1;
    }
    const stateLines = Object.entries(counts).map(([s, c]) => `    ${s}: ${c}`).join('\n');
    return `─── Task Graph Summary ────────────────────────────────
  Total Tasks: ${tasks.length}
  State Distribution:
${stateLines}`;
  }

  private sectionValidation(tasks: TaskNodeRow[]): string {
    let totalPassed = 0, totalFailed = 0, totalSkipped = 0;
    for (const t of tasks) {
      const summary = this.validationRepo.getSummary(t.task_id);
      totalPassed += summary.passed;
      totalFailed += summary.failed;
      totalSkipped += summary.skipped;
    }
    return `─── Validation Summary ────────────────────────────────
  Layers Passed: ${totalPassed}
  Layers Failed: ${totalFailed}
  Layers Skipped: ${totalSkipped}`;
  }

  private sectionVerification(tasks: TaskNodeRow[]): string {
    const verified = tasks.filter(t => t.verification_state === 'PASSED').length;
    const failed = tasks.filter(t => t.verification_state === 'FAILED').length;
    const uncertain = tasks.filter(t => t.verification_state === 'UNCERTAIN').length;
    return `─── Verification Summary ──────────────────────────────
  Verified (PASS): ${verified}
  Failed: ${failed}
  Uncertain: ${uncertain}`;
  }

  private sectionMetrics(metrics?: MetricsRow): string {
    if (!metrics) return `─── Completion Metrics ────────────────────────────────\n  (no metrics recorded)`;
    return `─── Completion Metrics ────────────────────────────────
  Execution:              ${metrics.execution_pct.toFixed(1)}%
  Validation:             ${metrics.validation_pct.toFixed(1)}%
  Verification:           ${metrics.verification_pct.toFixed(1)}%
  Dependencies:           ${metrics.dependency_pct.toFixed(1)}%
  Confidence-Weighted:    ${metrics.confidence_weighted_pct.toFixed(1)}%
  Risk-Adjusted:          ${metrics.risk_adjusted_pct.toFixed(1)}%
  Convergence Stability:  ${metrics.convergence_stability_pct.toFixed(1)}%
  Requirement Coverage:   ${metrics.requirement_coverage_pct.toFixed(1)}%
  Edge Case Coverage:     ${metrics.edge_case_coverage_pct.toFixed(1)}%
  Recovery Readiness:     ${metrics.recovery_readiness_pct.toFixed(1)}%`;
  }

  private sectionRecovery(tasks: TaskNodeRow[], auditLog: any[]): string {
    const recoveries = auditLog.filter((l: any) => l.event_type === 'RECOVERY_INITIATED').length;
    const escalations = auditLog.filter((l: any) => l.event_type === 'HUMAN_ESCALATION').length;
    const retries = tasks.reduce((sum, t) => sum + t.retry_count, 0);
    return `─── Recovery Summary ──────────────────────────────────
  Recovery Initiations: ${recoveries}
  Human Escalations: ${escalations}
  Total Retries: ${retries}`;
  }

  private sectionResources(session: SessionRow): string {
    return `─── Resource Usage ────────────────────────────────────
  Tokens Used: ${session.total_tokens_used.toLocaleString()}
  Estimated Cost: $${session.estimated_cost_usd.toFixed(4)}`;
  }

  private sectionOpenItems(tasks: TaskNodeRow[]): string {
    const open = tasks.filter(t => !['COMPLETE', 'WAIVED'].includes(t.execution_state));
    if (open.length === 0) return `─── Open Items ────────────────────────────────────────\n  None — all tasks complete.`;

    const items = open.map(t => `  [${t.execution_state}] ${t.task_id.slice(0, 8)}: ${t.description.slice(0, 60)}`).join('\n');
    return `─── Open Items ────────────────────────────────────────\n${items}`;
  }

  private sectionCompletionChecklist(tasks: TaskNodeRow[], metrics?: MetricsRow): string {
    const checks = [
      { label: 'All tasks COMPLETE or WAIVED', pass: tasks.every(t => ['COMPLETE', 'WAIVED'].includes(t.execution_state)) },
      { label: 'All required validations PASSED', pass: tasks.every(t => t.validation_state === 'PASSED' || t.execution_state === 'WAIVED') },
      { label: 'All verifications PASSED', pass: tasks.every(t => t.verification_state === 'PASSED' || t.execution_state === 'WAIVED') },
      { label: 'Execution metric at 100%', pass: (metrics?.execution_pct ?? 0) >= 100 },
      { label: 'Verification metric at 100%', pass: (metrics?.verification_pct ?? 0) >= 100 },
      { label: 'No FAILED tasks remaining', pass: !tasks.some(t => t.execution_state === 'FAILED') },
    ];

    const checkLines = checks.map(c => `  ${c.pass ? '✅' : '❌'} ${c.label}`).join('\n');
    const allPassed = checks.every(c => c.pass);

    return `─── Verified Completion Checklist ──────────────────────
${checkLines}

  OVERALL: ${allPassed ? '✅ VERIFIED CONVERGENCE' : '❌ INCOMPLETE'}
═══════════════════════════════════════════════════════`;
  }
}
