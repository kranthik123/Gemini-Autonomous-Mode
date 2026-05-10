"use strict";
/**
 * AUTONOMOUS MODE — Database Schema
 *
 * Defines all 8 tables plus the schema_version table.
 * WAL mode enabled, foreign key enforcement enabled.
 */
Object.defineProperty(exports, "__esModule", { value: true });
exports.PERMITTED_TRANSITIONS = exports.FORBIDDEN_TRANSITIONS = exports.CREATE_SCHEMA_SQL = exports.SCHEMA_VERSION = void 0;
/**
 * SQL statements to create the complete database schema.
 * Executed in order on new session database creation.
 */
exports.SCHEMA_VERSION = 1;
exports.CREATE_SCHEMA_SQL = `
-- Schema version tracking
CREATE TABLE IF NOT EXISTS schema_version (
  version       INTEGER PRIMARY KEY,
  applied_at    TEXT NOT NULL
);

-- Session metadata
CREATE TABLE IF NOT EXISTS sessions (
  session_id        TEXT PRIMARY KEY,
  created_at        TEXT NOT NULL,
  updated_at        TEXT NOT NULL,
  status            TEXT NOT NULL CHECK(status IN ('ACTIVE', 'PAUSED', 'COMPLETE', 'INCOMPLETE')),
  raw_objective     TEXT NOT NULL,
  config_snapshot   TEXT NOT NULL,
  convergence_state TEXT NOT NULL CHECK(convergence_state IN ('CONVERGING', 'STABLE', 'DIVERGING', 'COMPLETE')),
  final_report      TEXT,
  total_tokens_used INTEGER NOT NULL DEFAULT 0,
  estimated_cost_usd REAL NOT NULL DEFAULT 0.0
);

-- Task graph nodes
CREATE TABLE IF NOT EXISTS task_nodes (
  task_id            TEXT PRIMARY KEY,
  session_id         TEXT NOT NULL REFERENCES sessions(session_id),
  parent_task_id     TEXT REFERENCES task_nodes(task_id),
  description        TEXT NOT NULL,
  created_at         TEXT NOT NULL,
  updated_at         TEXT NOT NULL,
  execution_state    TEXT NOT NULL CHECK(execution_state IN (
    'UNDISCOVERED', 'DISCOVERED', 'ANALYZING', 'PLANNED', 'READY',
    'EXECUTING', 'BLOCKED', 'VALIDATING', 'FAILED', 'REPAIRING',
    'VERIFYING', 'VERIFIED', 'COMPLETE', 'REOPENED', 'WAIVED'
  )),
  validation_state   TEXT NOT NULL CHECK(validation_state IN ('PENDING', 'PARTIAL', 'PASSED', 'FAILED')),
  verification_state TEXT NOT NULL CHECK(verification_state IN ('PENDING', 'PASSED', 'FAILED', 'UNCERTAIN')),
  confidence_score   REAL NOT NULL DEFAULT 0.0 CHECK(confidence_score >= 0.0 AND confidence_score <= 1.0),
  risk_score         REAL NOT NULL DEFAULT 0.5 CHECK(risk_score >= 0.0 AND risk_score <= 1.0),
  convergence_status TEXT NOT NULL CHECK(convergence_status IN ('OPEN', 'CONVERGING', 'STABLE', 'CLOSED')),
  retry_count        INTEGER NOT NULL DEFAULT 0,
  max_retries        INTEGER NOT NULL DEFAULT 5,
  blocking_conditions TEXT,
  requirements       TEXT NOT NULL DEFAULT '[]',
  acceptance_criteria TEXT NOT NULL DEFAULT '[]',
  discovered_by      TEXT NOT NULL CHECK(discovered_by IN ('PLANNER', 'EXECUTOR', 'VERIFIER', 'USER', 'RECOVERY_AGENT')),
  target_files       TEXT DEFAULT '[]',
  waiver_reason      TEXT
);

-- Task dependency edges
CREATE TABLE IF NOT EXISTS task_dependencies (
  dependency_id  TEXT PRIMARY KEY,
  task_id        TEXT NOT NULL REFERENCES task_nodes(task_id),
  depends_on_id  TEXT NOT NULL REFERENCES task_nodes(task_id),
  dependency_type TEXT NOT NULL CHECK(dependency_type IN ('HARD', 'SOFT')),
  resolved       INTEGER NOT NULL DEFAULT 0 CHECK(resolved IN (0, 1))
);

-- Evidence records from tool results and sub-agent outputs
CREATE TABLE IF NOT EXISTS evidence_records (
  evidence_id    TEXT PRIMARY KEY,
  task_id        TEXT NOT NULL REFERENCES task_nodes(task_id),
  session_id     TEXT NOT NULL,
  created_at     TEXT NOT NULL,
  evidence_type  TEXT NOT NULL CHECK(evidence_type IN (
    'SHELL_EXIT_CODE', 'SHELL_STDOUT', 'SHELL_STDERR',
    'FILE_WRITE_CONFIRM', 'FILE_READ_CONTENT',
    'TEST_RESULT', 'STATIC_ANALYSIS', 'BUILD_RESULT', 'RUNTIME_LOG',
    'VERIFIER_VERDICT', 'VALIDATOR_VERDICT', 'RECOVERY_PLAN',
    'HUMAN_CONFIRMATION', 'CONVERGENCE_SNAPSHOT'
  )),
  source_agent   TEXT NOT NULL CHECK(source_agent IN (
    'PLANNER', 'EXECUTOR', 'VALIDATOR', 'VERIFIER',
    'RECOVERY_AGENT', 'CONVERGENCE_MONITOR', 'ORCHESTRATOR', 'HUMAN'
  )),
  source_tool    TEXT,
  raw_output     TEXT NOT NULL,
  parsed_result  TEXT NOT NULL CHECK(parsed_result IN ('PASS', 'FAIL', 'UNCERTAIN', 'INFO')),
  confidence     REAL NOT NULL CHECK(confidence >= 0.0 AND confidence <= 1.0),
  reproducible   INTEGER NOT NULL CHECK(reproducible IN (0, 1)),
  fabricated     INTEGER NOT NULL DEFAULT 0 CHECK(fabricated = 0),
  metadata       TEXT
);

-- Validation results per layer per task
CREATE TABLE IF NOT EXISTS validation_results (
  result_id        TEXT PRIMARY KEY,
  task_id          TEXT NOT NULL REFERENCES task_nodes(task_id),
  evidence_id      TEXT NOT NULL REFERENCES evidence_records(evidence_id),
  validation_layer INTEGER NOT NULL CHECK(validation_layer >= 1 AND validation_layer <= 20),
  layer_name       TEXT NOT NULL,
  verdict          TEXT NOT NULL CHECK(verdict IN ('PASS', 'FAIL', 'SKIPPED', 'NOT_APPLICABLE')),
  skip_reason      TEXT,
  failure_detail   TEXT,
  ran_at           TEXT NOT NULL
);

-- State transition audit trail
CREATE TABLE IF NOT EXISTS state_transitions (
  transition_id   TEXT PRIMARY KEY,
  task_id         TEXT NOT NULL REFERENCES task_nodes(task_id),
  from_state      TEXT NOT NULL,
  to_state        TEXT NOT NULL,
  transitioned_at TEXT NOT NULL,
  triggered_by    TEXT NOT NULL,
  reason          TEXT NOT NULL
);

-- Completion metrics snapshots
CREATE TABLE IF NOT EXISTS completion_metrics (
  metric_id                   TEXT PRIMARY KEY,
  session_id                  TEXT NOT NULL REFERENCES sessions(session_id),
  recorded_at                 TEXT NOT NULL,
  execution_pct               REAL NOT NULL,
  validation_pct              REAL NOT NULL,
  verification_pct            REAL NOT NULL,
  dependency_pct              REAL NOT NULL,
  confidence_weighted_pct     REAL NOT NULL,
  risk_adjusted_pct           REAL NOT NULL,
  convergence_stability_pct   REAL NOT NULL,
  requirement_coverage_pct    REAL NOT NULL,
  edge_case_coverage_pct      REAL NOT NULL,
  recovery_readiness_pct      REAL NOT NULL
);

-- Immutable audit log
CREATE TABLE IF NOT EXISTS audit_log (
  log_id         TEXT PRIMARY KEY,
  session_id     TEXT NOT NULL,
  logged_at      TEXT NOT NULL,
  event_type     TEXT NOT NULL CHECK(event_type IN (
    'SESSION_START', 'SESSION_END', 'SESSION_PAUSE', 'SESSION_RESUME',
    'TASK_CREATED', 'TASK_STATE_TRANSITION', 'TASK_REOPENED',
    'SUB_AGENT_SPAWNED', 'SUB_AGENT_COMPLETED', 'SUB_AGENT_FAILED',
    'PROMPT_INJECTED', 'RESPONSE_PARSED',
    'TOOL_CALL_RECORDED', 'TOOL_RESULT_RECORDED',
    'VALIDATION_RUN', 'VERIFICATION_RUN', 'EVIDENCE_RECORDED',
    'RECOVERY_INITIATED', 'CONVERGENCE_EVALUATED',
    'HUMAN_ESCALATION', 'HUMAN_RESPONSE_RECEIVED',
    'INTEGRITY_VIOLATION', 'RATE_LIMIT_BACKOFF'
  )),
  task_id        TEXT,
  agent_role     TEXT,
  hook_name      TEXT,
  summary        TEXT NOT NULL,
  payload        TEXT,
  integrity_hash TEXT NOT NULL
);

-- Indexes for common queries
CREATE INDEX IF NOT EXISTS idx_task_nodes_session ON task_nodes(session_id);
CREATE INDEX IF NOT EXISTS idx_task_nodes_state ON task_nodes(execution_state);
CREATE INDEX IF NOT EXISTS idx_task_nodes_parent ON task_nodes(parent_task_id);
CREATE INDEX IF NOT EXISTS idx_task_deps_task ON task_dependencies(task_id);
CREATE INDEX IF NOT EXISTS idx_task_deps_depends ON task_dependencies(depends_on_id);
CREATE INDEX IF NOT EXISTS idx_evidence_task ON evidence_records(task_id);
CREATE INDEX IF NOT EXISTS idx_evidence_session ON evidence_records(session_id);
CREATE INDEX IF NOT EXISTS idx_validation_task ON validation_results(task_id);
CREATE INDEX IF NOT EXISTS idx_transitions_task ON state_transitions(task_id);
CREATE INDEX IF NOT EXISTS idx_metrics_session ON completion_metrics(session_id);
CREATE INDEX IF NOT EXISTS idx_audit_session ON audit_log(session_id);
CREATE INDEX IF NOT EXISTS idx_audit_task ON audit_log(task_id);
CREATE INDEX IF NOT EXISTS idx_audit_type ON audit_log(event_type);
`;
/**
 * Forbidden state transitions — enforced at the application level.
 * These transitions must NEVER be allowed.
 */
exports.FORBIDDEN_TRANSITIONS = [
    ['EXECUTING', 'COMPLETE'],
    ['EXECUTING', 'VERIFIED'],
    ['VALIDATING', 'COMPLETE'],
    ['VERIFYING', 'COMPLETE'],
    // Any state → COMPLETE unless previous state was VERIFIED
    // (enforced in state machine logic, not as a simple pair)
];
/**
 * Permitted state transitions — the only transitions allowed.
 */
exports.PERMITTED_TRANSITIONS = new Map([
    ['UNDISCOVERED', ['DISCOVERED']],
    ['DISCOVERED', ['ANALYZING']],
    ['ANALYZING', ['PLANNED', 'DISCOVERED']],
    ['PLANNED', ['READY', 'BLOCKED']],
    ['READY', ['EXECUTING']],
    ['EXECUTING', ['VALIDATING', 'FAILED', 'BLOCKED']],
    ['BLOCKED', ['READY']],
    ['VALIDATING', ['VERIFYING', 'FAILED']],
    ['VERIFYING', ['VERIFIED', 'FAILED', 'VALIDATING']],
    ['VERIFIED', ['COMPLETE', 'REOPENED']],
    ['COMPLETE', ['REOPENED']],
    ['FAILED', ['REPAIRING', 'BLOCKED']],
    ['REPAIRING', ['EXECUTING', 'FAILED']],
    ['REOPENED', ['READY']],
]);
//# sourceMappingURL=schema.js.map