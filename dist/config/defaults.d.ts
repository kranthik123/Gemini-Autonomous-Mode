/**
 * AUTONOMOUS MODE — Default Configuration
 *
 * Full configuration schema for the autonomous.config.json file.
 * All fields have defaults. The file is created on first run if absent.
 */
export interface AutonomousConfig {
    version: string;
    execution: {
        max_retries_per_task: number;
        max_total_session_retries: number;
        max_session_duration_minutes: number;
        max_concurrent_executors: number;
        max_concurrent_validators: number;
        executor_file_conflict_strategy: 'QUEUE' | 'REJECT';
        backoff_initial_ms: number;
        backoff_multiplier: number;
        backoff_max_ms: number;
    };
    convergence: {
        convergence_check_interval_seconds: number;
        min_verifier_passes_for_stability: number;
        convergence_confidence_threshold: number;
        convergence_stability_window: number;
        divergence_alert_threshold: number;
    };
    escalation: {
        escalate_after_consecutive_verifier_uncertain: number;
        escalate_after_recovery_agent_failures: number;
        escalate_after_task_retry_limit: boolean;
        escalate_on_unresolvable_ambiguity: boolean;
        escalate_on_cost_budget_exceeded: boolean;
        cost_budget_usd: number;
        token_budget_total: number;
    };
    validation: {
        required_layers: number[];
        optional_layers: number[];
        layer_skip_requires_reason: boolean;
        rerun_all_layers_on_repair: boolean;
        regression_check_on_every_file_change: boolean;
        validation_timeout_seconds: number;
    };
    verification: {
        verifier_confidence_pass_threshold: number;
        verifier_confidence_uncertain_threshold: number;
        max_verifier_cycles_per_task: number;
        verifier_must_pass_consecutively: number;
    };
    observability: {
        audit_log_enabled: boolean;
        audit_log_integrity_hashing: boolean;
        display_task_graph_on_start: boolean;
        display_progress_interval_seconds: number;
        display_format: 'tree' | 'flat';
        log_level: 'DEBUG' | 'INFO' | 'WARN' | 'ERROR';
        metrics_snapshot_interval_seconds: number;
    };
    safety: {
        require_human_approval_for_destructive_operations: boolean;
        destructive_operation_patterns: string[];
        max_files_modified_per_executor_cycle: number;
        sandbox_mode: boolean;
        sandbox_allowed_paths: string[];
    };
    resumability: {
        auto_prompt_resume_on_start: boolean;
        checkpoint_interval_seconds: number;
        archive_completed_sessions_after_days: number;
    };
    cost_estimation: {
        rate_per_1k_tokens_usd: number;
    };
}
export declare const DEFAULT_CONFIG: AutonomousConfig;
//# sourceMappingURL=defaults.d.ts.map