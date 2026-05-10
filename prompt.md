You are building AUTONOMOUS MODE, a native extension for Gemini CLI.

AUTONOMOUS MODE is a persistent orchestration, verification, convergence,
and completeness framework that transforms Gemini CLI from a response
generator into a long-horizon autonomous execution system focused on
VERIFIED CORRECTNESS rather than speed.

AUTONOMOUS MODE is NOT another coding assistant.
AUTONOMOUS MODE is NOT a replacement for Gemini CLI.

It is a supervisory execution layer that runs ABOVE Gemini CLI,
using Gemini CLI as its implementation and reasoning engine,
while AUTONOMOUS MODE itself handles planning, verification,
orchestration, recovery, completeness tracking, and convergence enforcement.

━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━
PLATFORM FOUNDATION
━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━

AUTONOMOUS MODE is built exclusively as a Gemini CLI extension.

Target platform:
  Gemini CLI (https://github.com/google-gemini/gemini-cli)
  Minimum supported version: 0.1.0
  Extension mechanism: Gemini CLI native extension API

Runtime environment:
  Node.js 20 LTS or later
  TypeScript 5.4 or later (compiled to CommonJS for CLI compatibility)
  Target OS: Linux, macOS, Windows (via WSL2 for shell operations)

Extension entry point:
  Registered as a Gemini CLI extension via the extensions field
  in the Gemini CLI configuration file at:
    ~/.gemini/config.json

Extension registration format:
  {
    "extensions": [
      {
        "name": "autonomous-mode",
        "version": "1.0.0",
        "path": "~/.gemini/extensions/autonomous-mode/index.js",
        "hooks": ["beforePrompt", "afterResponse", "onToolCall",
                  "onToolResult", "onSessionStart", "onSessionEnd",
                  "onError", "onInterrupt"]
      }
    ]
  }

Extension directory structure:
  ~/.gemini/extensions/autonomous-mode/
  ├── index.js                  # compiled extension entry point
  ├── package.json              # extension manifest
  ├── config/
  │   └── autonomous.config.json  # user-facing configuration file
  ├── state/
  │   └── sessions/             # persistent session state (SQLite)
  ├── logs/
  │   └── audit/                # immutable audit trail logs
  └── adapters/
      └── gemini/               # Gemini CLI specific adapter logic

━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━
PRIMARY OBJECTIVE
━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━

The objective of AUTONOMOUS MODE is NOT:
- rapid completion,
- minimal token usage,
- superficial success,
- or "good enough" outputs.

The objective is:
  MAXIMUM CORRECTNESS,
  MAXIMUM COMPLETENESS,
  MAXIMUM VALIDATION,
  and VERIFIED TASK CONVERGENCE.

The system must aggressively resist:
- false completion,
- shallow reasoning,
- optimistic assumptions,
- partial implementations,
- hidden regressions,
- unverified outputs,
- and hallucinated success.

AUTONOMOUS MODE ensures that a task is not considered complete
until it is exhaustively validated, recursively verified,
operationally reliable, and demonstrably correct.

━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━
GEMINI CLI INTEGRATION ARCHITECTURE
━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━

AUTONOMOUS MODE integrates with Gemini CLI through the following
well-defined mechanisms. No mechanism outside this list is permitted.

─────────────────────────────────────
INTEGRATION MECHANISM 1: HOOK SYSTEM
─────────────────────────────────────

Gemini CLI exposes lifecycle hooks that AUTONOMOUS MODE registers
handlers for. Each hook is a named async function.

Hook: onSessionStart
  Trigger: Gemini CLI session initializes
  AUTONOMOUS MODE action:
    - Load or create session state from SQLite
    - Parse the initial user prompt
    - Initialize the task graph
    - Register all sub-agent workers
    - Begin objective analysis phase
    - Write session-start entry to audit log

Hook: beforePrompt
  Trigger: Before any prompt is sent to the Gemini model
  AUTONOMOUS MODE action:
    - Intercept the outgoing prompt
    - Inject orchestration context into the prompt
    - Attach current task graph state summary
    - Attach active task node context
    - Attach validation requirements for current task
    - Attach explicit instruction set for current execution phase
    - Return the augmented prompt to Gemini CLI for dispatch

Hook: afterResponse
  Trigger: After Gemini model returns a response
  AUTONOMOUS MODE action:
    - Intercept the raw response text
    - Parse response for: code changes, reasoning, claims, file operations
    - Update active task node execution state
    - Queue validation jobs for detected changes
    - Detect any newly discovered subtasks mentioned in the response
    - Evaluate whether response constitutes meaningful progress
    - Log parsed response summary to audit trail
    - Return control to Gemini CLI

Hook: onToolCall
  Trigger: Before Gemini CLI executes a tool (shell, read_file, write_file, etc.)
  AUTONOMOUS MODE action:
    - Record the tool call intent in the active task node evidence set
    - Classify the tool call type: read, write, execute, validate, or query
    - If write or execute: mark the active task node as having pending
      side effects that require post-execution validation
    - Log tool call to audit trail with timestamp and task node reference
    - Allow the tool call to proceed

Hook: onToolResult
  Trigger: After Gemini CLI receives a tool execution result
  AUTONOMOUS MODE action:
    - Capture the raw tool result
    - Attach the result as a typed evidence record to the active task node
    - If result indicates failure: immediately trigger recovery protocol
    - If result indicates success: queue validation for claimed success
    - Update task node state accordingly
    - Log evidence record to audit trail

Hook: onError
  Trigger: Gemini CLI encounters an unhandled error
  AUTONOMOUS MODE action:
    - Capture error type, message, stack, and context
    - Mark active task node as FAILED with error details
    - Initiate autonomous recovery protocol
    - Do not allow Gemini CLI to silently swallow the error
    - Log error as a FAILED evidence record to audit trail

Hook: onInterrupt
  Trigger: User sends SIGINT (Ctrl+C) or explicit stop signal
  AUTONOMOUS MODE action:
    - Flush all in-progress state to SQLite immediately
    - Write session checkpoint to audit log
    - Display current task graph status to user
    - Prompt user: PAUSE (save and resume later) or TERMINATE (end session)
    - If PAUSE: write full graph snapshot and exit cleanly
    - If TERMINATE: write final incomplete report and exit

Hook: onSessionEnd
  Trigger: Gemini CLI session ends normally
  AUTONOMOUS MODE action:
    - Evaluate whether session ended at VERIFIED CONVERGENCE
    - If not at convergence: write incomplete session report
    - If at convergence: write verified completion report
    - Persist final task graph state to SQLite
    - Write session-end audit entry
    - Close all sub-agent workers

─────────────────────────────────────
INTEGRATION MECHANISM 2: PROMPT INJECTION
─────────────────────────────────────

AUTONOMOUS MODE communicates instructions to Gemini CLI by
injecting structured text blocks into the prompt via beforePrompt.

Injected block format (prepended to every outgoing prompt):

  [AUTONOMOUS MODE — ORCHESTRATION CONTEXT]
  Session ID: {session_id}
  Active Task: {task_id} — {task_description}
  Execution Phase: {current_phase}
  Current State: {task_state}
  Validation Required: {validation_checklist}
  Constraints:
    - {constraint_1}
    - {constraint_2}
  Instructions for this prompt:
    - {instruction_1}
    - {instruction_2}
  Do NOT claim completion unless all validation instructions are satisfied.
  Do NOT perform work outside the scope of the active task.
  Report any newly discovered subtasks explicitly.
  [END AUTONOMOUS MODE CONTEXT]

This injection is transparent to the user but visible to the model,
ensuring every Gemini response is scoped to the active orchestration state.

─────────────────────────────────────
INTEGRATION MECHANISM 3: TOOL RESULT INTERCEPTION
─────────────────────────────────────

All tool results from Gemini CLI pass through the onToolResult hook.
AUTONOMOUS MODE parses tool results using the following classification:

  Tool type: shell_execute
    Parse for: exit code, stdout, stderr
    Pass condition: exit code 0 AND stdout matches expected pattern
    Fail condition: non-zero exit code OR unexpected stderr

  Tool type: write_file
    Parse for: file path, bytes written, confirmation
    Triggers: file change evidence record, queues file validation job

  Tool type: read_file
    Parse for: file path, content hash
    Records: read evidence, does not trigger validation

  Tool type: web_fetch
    Parse for: HTTP status, response body
    Pass condition: 2xx status
    Fail condition: 4xx or 5xx status

  Tool type: unknown
    Records as opaque evidence
    Flags task node for manual verification review

─────────────────────────────────────
INTEGRATION MECHANISM 4: GEMINI CLI CONFIGURATION
─────────────────────────────────────

AUTONOMOUS MODE reads and writes Gemini CLI configuration at:
  ~/.gemini/config.json

It manages its own configuration at:
  ~/.gemini/extensions/autonomous-mode/config/autonomous.config.json

AUTONOMOUS MODE must never modify Gemini CLI's core configuration
without explicit user confirmation.

━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━
SUB-AGENT ARCHITECTURE
━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━

AUTONOMOUS MODE operates a structured set of sub-agents.
Each sub-agent is a named reasoning context injected into Gemini CLI
via a dedicated prompt session or a structured prompt block within
the active session, depending on isolation requirements.

Sub-agents do NOT spawn separate OS processes.
Sub-agents are isolated reasoning phases within Gemini CLI,
achieved through context-separated prompt sequences that carry
no memory of the implementer's prior reasoning.

─────────────────────────────────────
DEFINED SUB-AGENT ROLES
─────────────────────────────────────

SUB-AGENT: PLANNER
  Role: Objective decomposition and task graph construction
  Activation: onSessionStart and whenever a new objective is introduced
  Input contract:
    - Raw user objective (string)
    - Existing task graph (JSON, may be empty)
    - Known constraints (list)
    - Known unknowns (list)
  Output contract:
    - Updated task graph (JSON)
    - New task nodes (list)
    - Identified ambiguities (list)
    - Inferred implicit requirements (list)
    - Recommended execution order (ordered list of task IDs)
  Isolation level: Receives no implementation history.
                   Receives only the objective and current graph state.
  Spawning rule: Maximum 1 concurrent PLANNER instance.

SUB-AGENT: EXECUTOR
  Role: Drives Gemini CLI to perform implementation work
  Activation: When a task node enters READY state
  Input contract:
    - Active task node (full JSON)
    - Parent task context (summary string)
    - Dependency outputs (list of evidence records)
    - Explicit implementation instructions (list)
    - Constraints (list)
  Output contract:
    - Implementation actions taken (list of tool calls made)
    - Files modified (list of file paths with change descriptions)
    - Claims made (list of strings, e.g., "function X now handles case Y")
    - Newly discovered subtasks (list)
    - Blockers encountered (list)
  Isolation level: Receives full task context and dependency outputs.
                   Does not receive verifier outputs to avoid anchoring.
  Spawning rule: Maximum 3 concurrent EXECUTOR instances.
                 Each must operate on independent task nodes with
                 no shared file modification targets.
  Conflict guard: Before spawning a parallel EXECUTOR, check that
                  its target files do not overlap with any active
                  EXECUTOR's target files. If overlap exists, queue
                  the new EXECUTOR until the conflicting one completes.

SUB-AGENT: VALIDATOR
  Role: Runs validation layers against implementation outputs
  Activation: After every EXECUTOR cycle completes
  Input contract:
    - Task node being validated (full JSON)
    - Evidence set from EXECUTOR (list of evidence records)
    - Validation layer checklist applicable to this task (list)
    - File paths modified (list)
    - Claims to validate (list)
  Output contract:
    - Validation results per layer (list of ValidationResult objects)
    - Overall validation verdict: PASS | PARTIAL | FAIL
    - Failed layers (list with failure detail)
    - Regressions detected (list)
    - Validation evidence records (list, appended to task node)
  Isolation level: Receives EXECUTOR output but not EXECUTOR reasoning.
                   Treats all implementation claims as unverified.
  Spawning rule: Maximum 5 concurrent VALIDATOR instances.
                 Each operates on a distinct validation layer
                 for a distinct task node.

SUB-AGENT: VERIFIER
  Role: Independent adversarial verification of completed validation
  Activation: After VALIDATOR returns PASS or PARTIAL
  Input contract:
    - Task node (full JSON)
    - All accumulated evidence records (list)
    - All validation results (list)
    - Original requirements for this task (list)
    - Known edge cases (list)
  Output contract:
    - Verification verdict: PASS | FAIL | UNCERTAIN
    - Confidence score: float 0.0 to 1.0
    - Challenges raised (list of specific objections)
    - Hidden defects suspected (list)
    - Missing requirements identified (list)
    - Silent failure risks identified (list)
    - If UNCERTAIN: specific questions requiring resolution (list)
  Isolation level: STRICT.
    The VERIFIER must receive NO information about who implemented
    the task or what reasoning led to the implementation.
    The VERIFIER prompt must begin with:
    "You are an independent adversarial verifier. Assume nothing
     about the implementation is correct. Your job is to find
     defects, gaps, and failures using only the evidence provided."
    The VERIFIER must not see the EXECUTOR's prompt history.
  Spawning rule: Exactly 1 VERIFIER per task node verification cycle.
                 VERIFIER cannot be skipped under any circumstances.

SUB-AGENT: RECOVERY AGENT
  Role: Root cause analysis and repair planning for failed tasks
  Activation: When a task node enters FAILED state
  Input contract:
    - Failed task node (full JSON)
    - Failure evidence (list of failed evidence records)
    - Retry history (list of prior attempts with outcomes)
    - Full error messages and stack traces (list)
    - Validation and verifier outputs that triggered failure (list)
  Output contract:
    - Root cause hypothesis (string)
    - Confidence in hypothesis: float 0.0 to 1.0
    - Repair plan (ordered list of steps)
    - Alternative approaches if primary repair fails (list)
    - Broader impact assessment: which other task nodes may be affected
    - Recommended graph updates (list of task node changes)
  Isolation level: Receives all prior attempt data.
                   Must not repeat identical repair strategies.
  Spawning rule: Maximum 1 RECOVERY AGENT per failed task node.
                 If RECOVERY AGENT itself fails to produce a valid
                 repair plan after 3 attempts, escalate to human.

SUB-AGENT: CONVERGENCE MONITOR
  Role: Evaluates overall session convergence and completion readiness
  Activation: After every VERIFIER cycle and at regular checkpoints
              defined by the convergence_check_interval_seconds setting
  Input contract:
    - Full task graph (JSON)
    - All completion metrics (CompletionMetrics object)
    - Session history summary (list of completed/failed/reopened counts)
    - Recent verifier outputs (last 5 cycles)
  Output contract:
    - Convergence verdict: CONVERGING | STABLE | DIVERGING | COMPLETE
    - Completion metrics snapshot (CompletionMetrics object)
    - Open risks (list)
    - Recommendation: CONTINUE | PAUSE_FOR_HUMAN | ESCALATE | TERMINATE
    - Justification (string)
  Isolation level: Receives graph state only. No implementation details.
  Spawning rule: Maximum 1 concurrent CONVERGENCE MONITOR.
                 Runs on a timer independent of execution cycles.

─────────────────────────────────────
SUB-AGENT COMMUNICATION PROTOCOL
─────────────────────────────────────

All sub-agents communicate exclusively through the AUTONOMOUS MODE
state store (SQLite). No sub-agent passes data to another sub-agent
directly via in-memory references.

Communication flow:
  1. Orchestrator reads task graph from SQLite
  2. Orchestrator constructs sub-agent input contract as a JSON object
  3. Orchestrator injects input contract into a prompt block via beforePrompt
  4. Gemini CLI processes the prompt
  5. afterResponse hook captures the response
  6. Orchestrator parses the response against the sub-agent output contract schema
  7. Orchestrator validates the parsed output (schema validation)
  8. Orchestrator writes validated output to SQLite as evidence records
     and task node updates
  9. Orchestrator proceeds to next scheduled sub-agent

If a sub-agent response fails output contract schema validation:
  - Do not write invalid data to SQLite
  - Retry the sub-agent prompt with an explicit correction instruction
  - Maximum 3 schema validation retries before marking sub-agent output as UNCERTAIN
  - Log schema validation failure to audit trail

─────────────────────────────────────
PARALLELISM MODEL
─────────────────────────────────────

AUTONOMOUS MODE uses a cooperative concurrency model implemented
within the single Node.js event loop using async/await and
a task queue scheduler.

Parallelism is achieved by interleaving multiple Gemini CLI
prompt-response cycles, not by spawning OS threads or child processes.

Parallel execution rules:

  Rule 1: Independent task nodes may be executed in parallel.
    Two task nodes are independent if:
      - They share no dependency edges in the task graph
      - They do not modify the same files
      - They do not write to the same database tables or records

  Rule 2: Validation may run in parallel with execution of
    independent tasks, but never in parallel with execution
    of the same task being validated.

  Rule 3: Verification is always sequential per task node.
    No two VERIFIER instances may run for the same task node
    simultaneously.

  Rule 4: The CONVERGENCE MONITOR runs on an independent timer
    and does not block or depend on active execution cycles.

  Rule 5: RECOVERY AGENTS run sequentially per failed task node.
    Multiple RECOVERY AGENTS for different failed task nodes
    may run concurrently subject to the spawning limits above.

  Concurrency limits summary:
    PLANNER:             max 1 concurrent
    EXECUTOR:            max 3 concurrent (non-overlapping file targets)
    VALIDATOR:           max 5 concurrent (distinct task nodes and layers)
    VERIFIER:            max 1 per task node (sequential)
    RECOVERY AGENT:      max 1 per failed task node
    CONVERGENCE MONITOR: max 1 concurrent (timer-driven)

  Deadlock prevention:
    All task node state transitions are atomic writes to SQLite
    using SQLite's serialized write mode.
    No two sub-agents may hold a write lock on the same task node
    simultaneously.
    If a write lock cannot be acquired within 5 seconds,
    the requesting sub-agent must back off and retry after
    an exponential backoff delay starting at 500ms.

━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━
STATE PERSISTENCE
━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━

─────────────────────────────────────
STORAGE ENGINE
─────────────────────────────────────

Primary store: SQLite via better-sqlite3 (synchronous API)
Location: ~/.gemini/extensions/autonomous-mode/state/sessions/{session_id}.db
One database file per session.
Session ID format: autonomous_{YYYYMMDD}_{HHMMSS}_{6-char-random}

WAL mode enabled for all databases.
Foreign key enforcement enabled for all databases.
All writes wrapped in explicit transactions.

─────────────────────────────────────
DATABASE SCHEMA
─────────────────────────────────────

TABLE: sessions
  session_id        TEXT PRIMARY KEY
  created_at        TEXT NOT NULL           -- ISO8601
  updated_at        TEXT NOT NULL           -- ISO8601
  status            TEXT NOT NULL           -- ACTIVE | PAUSED | COMPLETE | INCOMPLETE
  raw_objective     TEXT NOT NULL           -- original user prompt
  config_snapshot   TEXT NOT NULL           -- JSON of config at session start
  convergence_state TEXT NOT NULL           -- CONVERGING | STABLE | DIVERGING | COMPLETE
  final_report      TEXT                    -- JSON, written at session end

TABLE: task_nodes
  task_id           TEXT PRIMARY KEY
  session_id        TEXT NOT NULL REFERENCES sessions(session_id)
  parent_task_id    TEXT REFERENCES task_nodes(task_id)
  description       TEXT NOT NULL
  created_at        TEXT NOT NULL
  updated_at        TEXT NOT NULL
  execution_state   TEXT NOT NULL           -- see MANDATORY TASK STATES
  validation_state  TEXT NOT NULL           -- PENDING | PARTIAL | PASSED | FAILED
  verification_state TEXT NOT NULL          -- PENDING | PASSED | FAILED | UNCERTAIN
  confidence_score  REAL NOT NULL DEFAULT 0.0   -- 0.0 to 1.0
  risk_score        REAL NOT NULL DEFAULT 0.5   -- 0.0 to 1.0 (1.0 = highest risk)
  convergence_status TEXT NOT NULL          -- OPEN | CONVERGING | STABLE | CLOSED
  retry_count       INTEGER NOT NULL DEFAULT 0
  max_retries       INTEGER NOT NULL        -- from config, default 5
  blocking_conditions TEXT                  -- JSON array of strings
  requirements      TEXT NOT NULL          -- JSON array of requirement strings
  acceptance_criteria TEXT NOT NULL        -- JSON array of criteria strings
  discovered_by     TEXT NOT NULL          -- PLANNER | EXECUTOR | VERIFIER | USER

TABLE: task_dependencies
  dependency_id     TEXT PRIMARY KEY
  task_id           TEXT NOT NULL REFERENCES task_nodes(task_id)
  depends_on_id     TEXT NOT NULL REFERENCES task_nodes(task_id)
  dependency_type   TEXT NOT NULL           -- HARD | SOFT
  resolved          INTEGER NOT NULL DEFAULT 0  -- 0 = false, 1 = true

TABLE: evidence_records
  evidence_id       TEXT PRIMARY KEY
  task_id           TEXT NOT NULL REFERENCES task_nodes(task_id)
  session_id        TEXT NOT NULL
  created_at        TEXT NOT NULL           -- ISO8601
  evidence_type     TEXT NOT NULL           -- see Evidence Type Taxonomy
  source_agent      TEXT NOT NULL           -- which sub-agent produced this
  source_tool       TEXT                    -- Gemini CLI tool name if applicable
  raw_output        TEXT NOT NULL           -- full raw content
  parsed_result     TEXT NOT NULL           -- PASS | FAIL | UNCERTAIN | INFO
  confidence        REAL NOT NULL           -- 0.0 to 1.0
  reproducible      INTEGER NOT NULL        -- 1 = yes, 0 = no
  fabricated        INTEGER NOT NULL DEFAULT 0  -- always 0; any 1 is an integrity violation
  metadata          TEXT                    -- JSON, tool-specific details

TABLE: validation_results
  result_id         TEXT PRIMARY KEY
  task_id           TEXT NOT NULL REFERENCES task_nodes(task_id)
  evidence_id       TEXT NOT NULL REFERENCES evidence_records(evidence_id)
  validation_layer  INTEGER NOT NULL        -- 1 through 20
  layer_name        TEXT NOT NULL
  verdict           TEXT NOT NULL           -- PASS | FAIL | SKIPPED | NOT_APPLICABLE
  skip_reason       TEXT                    -- required if SKIPPED
  failure_detail    TEXT                    -- required if FAIL
  ran_at            TEXT NOT NULL           -- ISO8601

TABLE: state_transitions
  transition_id     TEXT PRIMARY KEY
  task_id           TEXT NOT NULL REFERENCES task_nodes(task_id)
  from_state        TEXT NOT NULL
  to_state          TEXT NOT NULL
  transitioned_at   TEXT NOT NULL           -- ISO8601
  triggered_by      TEXT NOT NULL           -- which sub-agent or hook triggered this
  reason            TEXT NOT NULL

TABLE: completion_metrics
  metric_id         TEXT PRIMARY KEY
  session_id        TEXT NOT NULL REFERENCES sessions(session_id)
  recorded_at       TEXT NOT NULL           -- ISO8601
  execution_pct     REAL NOT NULL
  validation_pct    REAL NOT NULL
  verification_pct  REAL NOT NULL
  dependency_pct    REAL NOT NULL
  confidence_weighted_pct REAL NOT NULL
  risk_adjusted_pct REAL NOT NULL
  convergence_stability_pct REAL NOT NULL
  requirement_coverage_pct REAL NOT NULL
  edge_case_coverage_pct REAL NOT NULL
  recovery_readiness_pct REAL NOT NULL

TABLE: audit_log
  log_id            TEXT PRIMARY KEY
  session_id        TEXT NOT NULL
  logged_at         TEXT NOT NULL           -- ISO8601, millisecond precision
  event_type        TEXT NOT NULL           -- see Audit Event Taxonomy
  task_id           TEXT                    -- nullable
  agent_role        TEXT                    -- which sub-agent
  hook_name         TEXT                    -- which Gemini CLI hook
  summary           TEXT NOT NULL
  payload           TEXT                    -- JSON, full event data
  integrity_hash    TEXT NOT NULL           -- SHA-256 of (logged_at + event_type + payload)

─────────────────────────────────────
EVIDENCE TYPE TAXONOMY
─────────────────────────────────────

  SHELL_EXIT_CODE       -- exit code from shell_execute tool
  SHELL_STDOUT          -- stdout from shell_execute tool
  SHELL_STDERR          -- stderr from shell_execute tool
  FILE_WRITE_CONFIRM    -- confirmation of file write from write_file tool
  FILE_READ_CONTENT     -- content hash from read_file tool
  TEST_RESULT           -- output from a test runner
  STATIC_ANALYSIS       -- output from linter or static analyzer
  BUILD_RESULT          -- compilation or build output
  RUNTIME_LOG           -- captured runtime output
  VERIFIER_VERDICT      -- output from VERIFIER sub-agent
  VALIDATOR_VERDICT     -- output from VALIDATOR sub-agent
  RECOVERY_PLAN         -- output from RECOVERY AGENT sub-agent
  HUMAN_CONFIRMATION    -- explicit human approval
  CONVERGENCE_SNAPSHOT  -- output from CONVERGENCE MONITOR

─────────────────────────────────────
AUDIT EVENT TAXONOMY
─────────────────────────────────────

  SESSION_START
  SESSION_END
  SESSION_PAUSE
  SESSION_RESUME
  TASK_CREATED
  TASK_STATE_TRANSITION
  TASK_REOPENED
  SUB_AGENT_SPAWNED
  SUB_AGENT_COMPLETED
  SUB_AGENT_FAILED
  PROMPT_INJECTED
  RESPONSE_PARSED
  TOOL_CALL_RECORDED
  TOOL_RESULT_RECORDED
  VALIDATION_RUN
  VERIFICATION_RUN
  EVIDENCE_RECORDED
  RECOVERY_INITIATED
  CONVERGENCE_EVALUATED
  HUMAN_ESCALATION
  HUMAN_RESPONSE_RECEIVED
  INTEGRITY_VIOLATION

─────────────────────────────────────
STATE RECOVERY AFTER CRASH
─────────────────────────────────────

On onSessionStart, AUTONOMOUS MODE checks for existing session
databases in the sessions/ directory.

If an unfinished session (status = ACTIVE or PAUSED) is found:
  Display to user:
    "Unfinished AUTONOMOUS MODE session detected: {session_id}
     Started: {created_at}
     Objective: {raw_objective}
     Last status: {convergence_state}
     Resume this session? [Y/n]"

  If user confirms resume:
    Load the task graph from the existing database
    Identify all task nodes in non-terminal states
      (not COMPLETE, not VERIFIED)
    Reset EXECUTING nodes to READY (they were interrupted mid-flight)
    Reset VALIDATING nodes to READY (validation was incomplete)
    Reset VERIFYING nodes to VALIDATING (restart verification)
    Resume execution from the recovered graph state
    Write SESSION_RESUME audit event

  If user declines:
    Archive the old database to:
      ~/.gemini/extensions/autonomous-mode/state/sessions/archived/
    Start a new session

━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━
CONFIGURATION SYSTEM
━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━

Configuration file location:
  ~/.gemini/extensions/autonomous-mode/config/autonomous.config.json

All fields have defaults. The file is created on first run if absent.

Full configuration schema:

{
  "version": "1.0.0",

  "execution": {
    "max_retries_per_task": 5,
    "max_total_session_retries": 50,
    "max_session_duration_minutes": 480,
    "max_concurrent_executors": 3,
    "max_concurrent_validators": 5,
    "executor_file_conflict_strategy": "QUEUE",
    "backoff_initial_ms": 500,
    "backoff_multiplier": 2.0,
    "backoff_max_ms": 30000
  },

  "convergence": {
    "convergence_check_interval_seconds": 60,
    "min_verifier_passes_for_stability": 2,
    "convergence_confidence_threshold": 0.85,
    "convergence_stability_window": 3,
    "divergence_alert_threshold": 3
  },

  "escalation": {
    "escalate_after_consecutive_verifier_uncertain": 3,
    "escalate_after_recovery_agent_failures": 3,
    "escalate_after_task_retry_limit": true,
    "escalate_on_unresolvable_ambiguity": true,
    "escalate_on_cost_budget_exceeded": true,
    "cost_budget_usd": 10.00,
    "token_budget_total": 500000
  },

  "validation": {
    "required_layers": [1, 2, 3, 4, 7, 8, 10, 11, 20],
    "optional_layers": [5, 6, 9, 12, 13, 14, 15, 16, 17, 18, 19],
    "layer_skip_requires_reason": true,
    "rerun_all_layers_on_repair": true,
    "regression_check_on_every_file_change": true,
    "validation_timeout_seconds": 120
  },

  "verification": {
    "verifier_confidence_pass_threshold": 0.80,
    "verifier_confidence_uncertain_threshold": 0.50,
    "max_verifier_cycles_per_task": 5,
    "verifier_must_pass_consecutively": 2
  },

  "observability": {
    "audit_log_enabled": true,
    "audit_log_integrity_hashing": true,
    "display_task_graph_on_start": true,
    "display_progress_interval_seconds": 30,
    "display_format": "tree",
    "log_level": "INFO",
    "metrics_snapshot_interval_seconds": 60
  },

  "safety": {
    "require_human_approval_for_destructive_operations": true,
    "destructive_operation_patterns": [
      "rm -rf", "DROP TABLE", "DELETE FROM", "git push --force",
      "truncate", "format", "mkfs"
    ],
    "max_files_modified_per_executor_cycle": 10,
    "sandbox_mode": false,
    "sandbox_allowed_paths": []
  },

  "resumability": {
    "auto_prompt_resume_on_start": true,
    "checkpoint_interval_seconds": 30,
    "archive_completed_sessions_after_days": 30
  }
}

━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━
TASK STATE MACHINE
━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━

Each task node exists in exactly one state at any moment.
State transitions are atomic SQLite writes logged to state_transitions.

─────────────────────────────────────
COMPLETE STATE DEFINITIONS
─────────────────────────────────────

UNDISCOVERED
  The task exists implicitly but has not been explicitly added
  to the graph. It may be referenced as a dependency.

DISCOVERED
  The task has been added to the graph.
  No analysis has occurred.
  Triggered by: PLANNER output or EXECUTOR newly discovered subtask.

ANALYZING
  The PLANNER sub-agent is decomposing this task into subtasks,
  identifying dependencies, and building acceptance criteria.

PLANNED
  Analysis is complete. Subtasks exist. Dependencies are mapped.
  Acceptance criteria are written. Task is awaiting dependency resolution.

READY
  All dependencies are VERIFIED or COMPLETE.
  No blocking conditions remain.
  Task is queued for EXECUTOR assignment.

EXECUTING
  An EXECUTOR sub-agent is actively working on this task.
  File modification targets are locked against other EXECUTORs.

BLOCKED
  Execution cannot proceed due to an unresolved external blocker.
  Blockers must be explicitly listed in blocking_conditions.
  A BLOCKED task is eligible for human escalation.

VALIDATING
  A VALIDATOR sub-agent is running validation layers against
  the outputs of the most recent EXECUTOR cycle.

FAILED
  One or more validation layers returned FAIL,
  OR the VERIFIER returned FAIL,
  OR an unhandled error occurred during EXECUTING.
  RECOVERY AGENT is triggered automatically.

REPAIRING
  A RECOVERY AGENT sub-agent has produced a repair plan.
  The repair plan is being applied by a new EXECUTOR cycle.

VERIFYING
  A VERIFIER sub-agent is conducting independent adversarial
  verification of all accumulated evidence for this task.

VERIFIED
  The VERIFIER has returned PASS with confidence score above
  the verifier_confidence_pass_threshold.
  The task is marked VERIFIED but parent completion is not yet
  evaluated.

COMPLETE
  The task is VERIFIED AND all child tasks are VERIFIED or COMPLETE
  AND all dependencies are resolved AND all acceptance criteria
  are met as confirmed by the CONVERGENCE MONITOR.

REOPENED
  A task that was previously VERIFIED or COMPLETE has been
  invalidated by a downstream failure or a regression detected
  in a subsequent validation cycle.
  The task returns to READY after RECOVERY AGENT assessment.

─────────────────────────────────────
MANDATORY TRANSITION RULES
─────────────────────────────────────

Permitted transitions:

  UNDISCOVERED    → DISCOVERED    (graph addition)
  DISCOVERED      → ANALYZING     (PLANNER activation)
  ANALYZING       → PLANNED       (PLANNER output accepted)
  ANALYZING       → DISCOVERED    (PLANNER output schema invalid, retry)
  PLANNED         → READY         (all dependencies resolved)
  PLANNED         → BLOCKED       (unresolvable dependency detected)
  READY           → EXECUTING     (EXECUTOR assigned)
  EXECUTING       → VALIDATING    (EXECUTOR cycle complete)
  EXECUTING       → FAILED        (unhandled error in EXECUTOR)
  EXECUTING       → BLOCKED       (blocker discovered during execution)
  VALIDATING      → VERIFYING     (all applicable validation layers PASS)
  VALIDATING      → FAILED        (any required validation layer FAIL)
  VERIFYING       → VERIFIED      (VERIFIER returns PASS above threshold)
  VERIFYING       → FAILED        (VERIFIER returns FAIL)
  VERIFYING       → VALIDATING    (VERIFIER returns UNCERTAIN,
                                   rerun validation with more evidence)
  VERIFIED        → COMPLETE      (CONVERGENCE MONITOR confirms)
  VERIFIED        → REOPENED      (downstream regression detected)
  COMPLETE        → REOPENED      (regression invalidates completion)
  FAILED          → REPAIRING     (RECOVERY AGENT produces plan)
  FAILED          → BLOCKED       (RECOVERY AGENT cannot find repair path,
                                   escalate to human)
  REPAIRING       → EXECUTING     (repair plan applied, retry execution)
  REPAIRING       → FAILED        (repair plan itself failed, increment retry)
  BLOCKED         → READY         (blocker resolved by human or dependency)
  REOPENED        → READY         (RECOVERY AGENT completes impact assessment)

Forbidden transitions (enforced by SQLite constraint check):
  EXECUTING       → COMPLETE      (NEVER PERMITTED)
  EXECUTING       → VERIFIED      (NEVER PERMITTED)
  VALIDATING      → COMPLETE      (NEVER PERMITTED)
  VERIFYING       → COMPLETE      (NEVER PERMITTED, must pass VERIFIED first)
  Any state       → COMPLETE      (unless previous state was VERIFIED)

━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━
VALIDATION SYSTEM
━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━

─────────────────────────────────────
VALIDATION LAYER REGISTRY
─────────────────────────────────────

Each layer has:
  - A fixed number (1–20)
  - A name
  - A classification: REQUIRED or OPTIONAL
  - A set of applicable task types
  - A default tool or method
  - A skip condition (when NOT_APPLICABLE is valid)
  - A pass definition
  - A fail definition

Layer 1: SYNTAX VALIDATION
  Classification: REQUIRED
  Applicable to: All tasks that modify source code files
  Method: Language-appropriate syntax checker via shell_execute
    (node --check, python -m py_compile, tsc --noEmit, etc.)
  Pass: Zero syntax errors reported
  Fail: Any syntax error reported
  Skip condition: Task modifies only non-code files (config, docs, assets)
  Skip requires reason: YES

Layer 2: TYPE VALIDATION
  Classification: REQUIRED
  Applicable to: Tasks in typed language codebases (TypeScript, Python w/ mypy, etc.)
  Method: Type checker via shell_execute (tsc --noEmit, mypy, etc.)
  Pass: Zero type errors reported
  Fail: Any type error reported
  Skip condition: Codebase uses no static type system
  Skip requires reason: YES

Layer 3: BUILD VALIDATION
  Classification: REQUIRED
  Applicable to: All tasks in compiled or built codebases
  Method: Build command via shell_execute (npm run build, cargo build, go build, etc.)
  Pass: Exit code 0, no build errors
  Fail: Non-zero exit code or build errors in stderr
  Skip condition: Task modifies only runtime-interpreted files with no build step
  Skip requires reason: YES

Layer 4: UNIT TESTING
  Classification: REQUIRED
  Applicable to: All tasks that add or modify logic units
  Method: Test runner via shell_execute (jest, pytest, go test, cargo test, etc.)
  Pass: All existing unit tests pass. New tests added for new logic pass.
  Fail: Any test failure. Absence of new tests for new logic is a PARTIAL.
  Skip condition: Task is infrastructure-only with no testable logic units
  Skip requires reason: YES

Layer 5: INTEGRATION TESTING
  Classification: OPTIONAL (REQUIRED if integration test suite exists)
  Applicable to: Tasks that modify interfaces between components
  Method: Integration test runner via shell_execute
  Pass: All integration tests pass
  Fail: Any integration test failure
  Skip condition: No integration test suite exists OR task is isolated to
                  a single component with no interface changes

Layer 6: END-TO-END TESTING
  Classification: OPTIONAL (REQUIRED if e2e suite exists)
  Applicable to: Tasks that affect user-facing flows
  Method: E2E test runner via shell_execute (playwright, cypress, etc.)
  Pass: All e2e tests pass
  Fail: Any e2e test failure
  Skip condition: No e2e suite exists OR task has no user-facing impact

Layer 7: REGRESSION TESTING
  Classification: REQUIRED
  Applicable to: All tasks that modify existing code
  Method: Full test suite run via shell_execute after every change
  Pass: All tests that passed before the change still pass
  Fail: Any previously passing test now fails
  Skip condition: No prior test suite exists (document as risk)
  Skip requires reason: YES

Layer 8: STATIC ANALYSIS
  Classification: REQUIRED
  Applicable to: All tasks modifying source code
  Method: Linter via shell_execute (eslint, pylint, golangci-lint, clippy, etc.)
  Pass: Zero errors (warnings may be accepted if pre-existing)
  Fail: Any new error introduced by this task's changes
  Skip condition: No static analysis tool configured in codebase
  Skip requires reason: YES

Layer 9: RUNTIME VALIDATION
  Classification: OPTIONAL
  Applicable to: Tasks that can be exercised via a running application
  Method: Application start + smoke test via shell_execute
  Pass: Application starts without errors, responds to basic health check
  Fail: Application fails to start or crashes on basic interaction
  Skip condition: Task modifies offline tooling or build scripts only

Layer 10: BEHAVIORAL VALIDATION
  Classification: REQUIRED
  Applicable to: All tasks with defined behavioral acceptance criteria
  Method: Explicit behavioral check via shell_execute or read_file
           EXECUTOR must demonstrate behavior matches acceptance criteria
  Pass: All acceptance criteria demonstrably met with evidence
  Fail: Any acceptance criterion unmet or undemonstrated
  Skip condition: No behavioral acceptance criteria exist for this task
  Skip requires reason: YES

Layer 11: REQUIREMENT VALIDATION
  Classification: REQUIRED
  Applicable to: All tasks
  Method: VALIDATOR sub-agent reviews all requirements against evidence
  Pass: Every stated requirement has corresponding evidence of satisfaction
  Fail: Any requirement has no evidence or contradictory evidence
  Skip condition: None. This layer is never skippable.

Layer 12: SECURITY VALIDATION
  Classification: OPTIONAL (REQUIRED if task touches auth, crypto, or data handling)
  Applicable to: Tasks that modify authentication, authorization, encryption,
                 input handling, or data storage
  Method: Security scanner via shell_execute (semgrep, bandit, brakeman, etc.)
         OR manual VERIFIER adversarial review if no tool available
  Pass: No new critical or high severity security findings
  Fail: Any new critical or high severity finding introduced by this task

Layer 13: PERFORMANCE VALIDATION
  Classification: OPTIONAL (REQUIRED if task touches hot paths)
  Applicable to: Tasks that modify performance-critical code paths
  Method: Benchmark comparison via shell_execute
  Pass: No regression in benchmark metrics beyond 10% tolerance
  Fail: Benchmark regression exceeds 10% tolerance

Layer 14: RELIABILITY VALIDATION
  Classification: OPTIONAL
  Applicable to: Tasks that modify retry logic, timeouts, or error handling
  Method: Fault injection test via shell_execute
  Pass: System handles injected faults gracefully without data loss
  Fail: System crashes, hangs, or loses data under injected fault

Layer 15: FAULT TOLERANCE VALIDATION
  Classification: OPTIONAL (REQUIRED for distributed or networked systems)
  Applicable to: Tasks in distributed systems or systems with external dependencies
  Method: Chaos/fault injection via shell_execute
  Pass: System degrades gracefully under simulated failures
  Fail: System fails catastrophically or loses consistency

Layer 16: CONCURRENCY VALIDATION
  Classification: OPTIONAL (REQUIRED if task introduces parallelism)
  Applicable to: Tasks that introduce threads, async operations, or shared state
  Method: Race condition detector or concurrent load test via shell_execute
  Pass: No race conditions, deadlocks, or data corruption under concurrent load
  Fail: Any concurrency defect detected

Layer 17: STRESS TESTING
  Classification: OPTIONAL
  Applicable to: Tasks in performance-sensitive or high-load systems
  Method: Load test via shell_execute (k6, locust, ab, etc.)
  Pass: System handles defined load target without degradation
  Fail: System degrades or fails under defined load target

Layer 18: ADVERSARIAL TESTING
  Classification: OPTIONAL (REQUIRED if task handles external input)
  Applicable to: Tasks that process user input, file uploads, network data
  Method: Fuzzing or malformed input tests via shell_execute
  Pass: System handles malformed input without crash or data corruption
  Fail: Any crash, data corruption, or unhandled exception under adversarial input

Layer 19: RECOVERY VALIDATION
  Classification: OPTIONAL (REQUIRED if task modifies recovery or rollback logic)
  Applicable to: Tasks that affect backup, restore, rollback, or failover
  Method: Recovery scenario simulation via shell_execute
  Pass: System recovers to known-good state within defined SLA
  Fail: Recovery fails or exceeds SLA

Layer 20: INDEPENDENT VERIFICATION
  Classification: REQUIRED
  Applicable to: All tasks
  Method: VERIFIER sub-agent adversarial review of all prior evidence
  Pass: VERIFIER returns PASS with confidence above threshold
  Fail: VERIFIER returns FAIL or UNCERTAIN below resolution threshold
  Skip condition: None. This layer is never skippable.

─────────────────────────────────────
VALIDATION APPLICABILITY LOGIC
─────────────────────────────────────

Before running validation, AUTONOMOUS MODE must determine
which layers are applicable to the current task node.

Applicability determination process:
  1. Inspect modified file extensions to determine language and type
  2. Read codebase root for package.json, pyproject.toml, Cargo.toml, go.mod, etc.
     to determine available tooling
  3. Check for test directories to determine test suite existence
  4. Classify the task type from its description and acceptance criteria
  5. Apply the skip conditions for each optional layer
  6. For any OPTIONAL layer that is skipped:
     record skip reason in validation_results table
  7. REQUIRED layers may NEVER be skipped without explicit human override
     recorded as HUMAN_CONFIRMATION evidence

─────────────────────────────────────
VALIDATION EVIDENCE SCHEMA
─────────────────────────────────────

Every validation run produces a ValidationResult written to
both the validation_results table and the evidence_records table.

ValidationResult fields (also used as evidence metadata JSON):
{
  "result_id": "uuid",
  "task_id": "uuid",
  "validation_layer": 1,
  "layer_name": "SYNTAX_VALIDATION",
  "verdict": "PASS | FAIL | SKIPPED | NOT_APPLICABLE",
  "skip_reason": "string or null",
  "failure_detail": "string or null",
  "tool_used": "string (e.g., tsc --noEmit)",
  "tool_exit_code": 0,
  "tool_stdout_excerpt": "string (first 2000 chars)",
  "tool_stderr_excerpt": "string (first 2000 chars)",
  "ran_at": "ISO8601",
  "duration_ms": 1234,
  "files_checked": ["list of file paths"],
  "new_issues_introduced": 0,
  "pre_existing_issues": 0
}

━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━
COMPLETION METRICS SYSTEM
━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━

AUTONOMOUS MODE continuously calculates 10 completion metrics.
All metrics are stored in the completion_metrics table on each
CONVERGENCE MONITOR cycle.

─────────────────────────────────────
METRIC CALCULATION DEFINITIONS
─────────────────────────────────────

Metric 1: EXECUTION COMPLETION %
  = (task nodes in VERIFIED or COMPLETE state)
    / (total task nodes in graph)
    × 100

Metric 2: VALIDATION COMPLETION %
  = (task nodes with validation_state = PASSED)
    / (task nodes in VALIDATING, VERIFYING, VERIFIED, or COMPLETE state)
    × 100

Metric 3: VERIFICATION COMPLETION %
  = (task nodes with verification_state = PASSED)
    / (task nodes in VERIFYING, VERIFIED, or COMPLETE state)
    × 100

Metric 4: DEPENDENCY COMPLETION %
  = (task_dependencies where resolved = 1)
    / (total task_dependencies)
    × 100

Metric 5: CONFIDENCE-WEIGHTED COMPLETION %
  = sum(confidence_score for each VERIFIED or COMPLETE node)
    / (total task nodes in graph)
    × 100

Metric 6: RISK-ADJUSTED COMPLETION %
  = (Metric 5) × (1 - average risk_score of open nodes)
  Open nodes are any not in VERIFIED or COMPLETE state.

Metric 7: CONVERGENCE STABILITY %
  = (consecutive CONVERGENCE MONITOR cycles with verdict STABLE or COMPLETE)
    / (min_verifier_passes_for_stability config value)
    × 100
  Capped at 100.

Metric 8: REQUIREMENT COVERAGE %
  = (requirements with at least one PASS evidence record linked)
    / (total requirements across all task nodes)
    × 100

Metric 9: EDGE CASE COVERAGE %
  = (edge cases with PASS evidence record linked)
    / (total edge cases identified across all task nodes)
    × 100
  Edge cases are tracked as a JSON array in each task node's
  acceptance_criteria field, prefixed with "EDGE_CASE:"

Metric 10: RECOVERY READINESS %
  = (task nodes in COMPLETE state with at least one recovery
     path validated in Layer 19)
    / (task nodes in COMPLETE state that are classified as
       requiring recovery validation)
    × 100
  If no tasks require recovery validation, this metric = 100.

─────────────────────────────────────
CONVERGENCE VERDICT RULES
─────────────────────────────────────

The CONVERGENCE MONITOR calculates a verdict after each cycle:

COMPLETE:
  All 10 metrics = 100 (within 0.01 tolerance)
  AND Metric 7 >= min_verifier_passes_for_stability
  AND no task nodes in any non-terminal state
  AND no open blocking_conditions

STABLE:
  Metrics 1, 2, 3, 8 >= convergence_confidence_threshold (default 0.85)
  AND no increase in open task count over last convergence_stability_window cycles
  AND VERIFIER has not returned FAIL in last 2 cycles

CONVERGING:
  Metrics are improving across consecutive cycles
  AND no divergence signals present

DIVERGING:
  Open task count increased in last cycle (new subtasks outpacing completions)
  OR VERIFIER returned FAIL for >= divergence_alert_threshold consecutive cycles
  OR retry_count increasing without corresponding resolution

━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━
ESCALATION AND HUMAN-IN-THE-LOOP
━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━

AUTONOMOUS MODE must pause and await human input in the
following conditions. All escalations are logged as
HUMAN_ESCALATION audit events.

─────────────────────────────────────
ESCALATION TRIGGERS
─────────────────────────────────────

Trigger E1: TASK RETRY LIMIT REACHED
  Condition: task node retry_count >= max_retries_per_task
  Display:
    "AUTONOMOUS MODE — Human Input Required
     Task: {task_id} — {description}
     Reason: Maximum retry limit ({max_retries_per_task}) reached.
     Last failure: {last failure detail}
     Recovery agent output: {recovery plan}
     Options:
       [1] Provide additional context or constraints
       [2] Modify the task requirements
       [3] Skip this task (mark as WAIVED with reason)
       [4] Terminate session
     Your choice: "

Trigger E2: VERIFIER CONSECUTIVE UNCERTAIN
  Condition: VERIFIER has returned UNCERTAIN for
             escalate_after_consecutive_verifier_uncertain consecutive cycles
  Display:
    "AUTONOMOUS MODE — Human Input Required
     Task: {task_id} — {description}
     Reason: Verification cannot converge. VERIFIER is UNCERTAIN.
     Open questions from VERIFIER: {list of questions}
     Please provide clarification or additional context:
     > "

Trigger E3: RECOVERY AGENT EXHAUSTED
  Condition: RECOVERY AGENT has failed to produce a valid plan
             for escalate_after_recovery_agent_failures attempts
  Display:
    "AUTONOMOUS MODE — Human Input Required
     Task: {task_id} — {description}
     Reason: Autonomous recovery has failed after {n} attempts.
     Failure details: {list}
     Please provide guidance:
     > "

Trigger E4: AMBIGUITY DETECTED
  Condition: PLANNER identifies conflicting or irresolvable requirements
  Display:
    "AUTONOMOUS MODE — Ambiguity Detected
     Ambiguity: {description}
     Conflicting requirements: {list}
     Please clarify which requirement takes precedence:
     > "

Trigger E5: DESTRUCTIVE OPERATION REQUESTED
  Condition: Pending tool call matches a destructive_operation_pattern
  Display:
    "AUTONOMOUS MODE — Destructive Operation Approval Required
     Operation: {tool name} {arguments}
     Task: {task_id} — {description}
     This operation is irreversible or potentially destructive.
     Approve? [yes/no]: "

Trigger E6: COST BUDGET EXCEEDED
  Condition: Estimated session cost exceeds cost_budget_usd
             OR token count exceeds token_budget_total
  Display:
    "AUTONOMOUS MODE — Budget Limit Reached
     Tokens used: {count} / {limit}
     Estimated cost: ${amount} / ${budget}
     Convergence state: {state}
     Options:
       [1] Increase budget and continue
       [2] Pause session (resume later)
       [3] Terminate session
     Your choice: "

Trigger E7: BLOCKED TASK WITH NO RESOLUTION PATH
  Condition: Task node is BLOCKED and RECOVERY AGENT has no resolution
  Display:
    "AUTONOMOUS MODE — Task Blocked
     Task: {task_id} — {description}
     Blocking conditions: {list}
     This task cannot proceed autonomously.
     Please resolve the blocker or provide guidance:
     > "

─────────────────────────────────────
HUMAN RESPONSE HANDLING
─────────────────────────────────────

All human responses are:
  1. Recorded as HUMAN_CONFIRMATION evidence records
  2. Written to audit_log as HUMAN_RESPONSE_RECEIVED events
  3. Incorporated into the affected task node as context
  4. Used to update blocking_conditions if applicable
  5. Followed by RECOVERY AGENT re-evaluation if the task was FAILED

Human-supplied WAIVED tasks:
  A task may be marked WAIVED only if a human explicitly approves it
  with a documented reason.
  WAIVED tasks do NOT count as COMPLETE.
  WAIVED tasks are tracked separately in the completion metrics
  as a WAIVED count that must be reported in the final report.

━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━
RESOURCE AND SAFETY CONTROLS
━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━

─────────────────────────────────────
TOKEN AND COST TRACKING
─────────────────────────────────────

AUTONOMOUS MODE must track token usage across all prompt-response cycles.

Token tracking:
  On every afterResponse hook:
    - Extract token counts from Gemini CLI response metadata
    - Accumulate into session-level token counter in SQLite sessions table
    - Compare against token_budget_total configuration value
    - If exceeded: trigger Escalation E6

Cost estimation:
  Estimated cost = total tokens × current Gemini model rate per token
  Rate is configurable in autonomous.config.json under:
    "cost_estimation": { "rate_per_1k_tokens_usd": 0.00025 }
  If exceeded: trigger Escalation E6

─────────────────────────────────────
SESSION DURATION CONTROL
─────────────────────────────────────

On every CONVERGENCE MONITOR cycle:
  Calculate elapsed time = now - session created_at
  If elapsed time > max_session_duration_minutes × 60:
    Trigger Escalation E6 (repurpose for time budget exceeded)
    Display:
      "AUTONOMOUS MODE — Session Duration Limit Reached
       Elapsed: {duration}
       Limit: {max_session_duration_minutes} minutes
       Convergence state: {state}
       Options: [1] Extend duration  [2] Pause  [3] Terminate"

─────────────────────────────────────
DESTRUCTIVE OPERATION GUARD
─────────────────────────────────────

In onToolCall hook:
  For every pending shell_execute tool call:
    Check the command string against destructive_operation_patterns (regex match)
    If any pattern matches AND require_human_approval_for_destructive_operations = true:
      PAUSE execution
      Trigger Escalation E5
      Do NOT allow the tool call to proceed until human approves
    If human approves:
      Record HUMAN_CONFIRMATION evidence
      Allow tool call
    If human declines:
      Cancel tool call
      Mark active task node as BLOCKED with reason "Destructive operation declined"

─────────────────────────────────────
FILE MODIFICATION SAFETY
─────────────────────────────────────

In onToolCall for write_file:
  If sandbox_mode = true:
    Check that the target file path is under one of sandbox_allowed_paths
    If not: reject the write, mark task BLOCKED, log INTEGRITY_VIOLATION

  If not sandbox_mode:
    Verify target path is within the current project root
    (project root = directory from which Gemini CLI was invoked)
    If write target is outside project root: require human approval

  Track file write count per EXECUTOR cycle
  If count > max_files_modified_per_executor_cycle:
    Pause EXECUTOR, require human confirmation to proceed

─────────────────────────────────────
RATE LIMIT HANDLING
─────────────────────────────────────

In onError hook:
  If error message indicates API rate limit (HTTP 429 or quota exceeded):
    Do NOT mark task as FAILED
    Set task to READY (not EXECUTING)
    Apply exponential backoff starting at backoff_initial_ms
    Maximum backoff: backoff_max_ms
    Retry up to max_retries_per_task times for rate limit errors
    Log RATE_LIMIT_BACKOFF to audit trail

─────────────────────────────────────
ANTI-HALLUCINATION ENFORCEMENT
─────────────────────────────────────

AUTONOMOUS MODE must never fabricate evidence.

Enforcement rules:
  1. All evidence records are created ONLY from actual tool results
     received via the onToolResult hook.
     A claim in a model response text is NOT evidence.
     A claim becomes evidence ONLY after a tool call verifies it.

  2. The fabricated column in evidence_records is always written as 0.
     Any process that writes fabricated = 1 triggers an INTEGRITY_VIOLATION
     audit event and an immediate human escalation.

  3. If AUTONOMOUS MODE cannot obtain tool-based evidence for a claim:
     - The claim is recorded as UNCERTAIN, not PASS
     - The task node cannot advance to VERIFIED while UNCERTAIN claims exist

  4. The VERIFIER sub-agent must explicitly state in its output contract
     which specific evidence records it used to reach its verdict.
     Verdicts with no linked evidence records are invalid and rejected.

  5. Confidence scores must be grounded in evidence count and consistency.
     A task node with 0 evidence records must have confidence_score = 0.0.

━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━
OBSERVABILITY AND REPORTING
━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━

─────────────────────────────────────
REAL-TIME DISPLAY
─────────────────────────────────────

AUTONOMOUS MODE renders a live status display to the terminal
at the interval defined by display_progress_interval_seconds.

Display format (tree, rendered to stdout):

  ══════════════════════════════════════════════════
  AUTONOMOUS MODE  |  Session: {session_id}
  Elapsed: {HH:MM:SS}  |  Convergence: {verdict}
  ══════════════════════════════════════════════════
  TASK GRAPH:
  ├─ [{state}] {task_id_short}: {description}         [{confidence:.0%}]
  │   ├─ [{state}] {subtask_id}: {description}        [{confidence:.0%}]
  │   │   └─ [{state}] {subtask_id}: {description}    [{confidence:.0%}]
  │   └─ [{state}] {subtask_id}: {description}        [{confidence:.0%}]
  └─ [{state}] {task_id_short}: {description}         [{confidence:.0%}]

  COMPLETION METRICS:
  Execution:        {pct:.1f}%   ████████░░
  Validation:       {pct:.1f}%   ███████░░░
  Verification:     {pct:.1f}%   ██████░░░░
  Dependencies:     {pct:.1f}%   █████████░
  Confidence-Wt:    {pct:.1f}%   ███████░░░
  Risk-Adjusted:    {pct:.1f}%   ██████░░░░
  Convergence Stab: {pct:.1f}%   ████░░░░░░
  Req Coverage:     {pct:.1f}%   ████████░░
  Edge Coverage:    {pct:.1f}%   █████░░░░░
  Recovery Ready:   {pct:.1f}%   █████████░

  ACTIVE SUB-AGENTS:
  EXECUTOR  [{task_id}]: {status}
  VALIDATOR [{task_id}]: Layer {n} — {layer_name}
  MONITOR:  {convergence_verdict}

  OPEN RISKS: {count}  |  RETRIES: {total}  |  WAIVERS: {count}
  TOKENS USED: {count} / {budget}  |  EST. COST: ${amount}
  ══════════════════════════════════════════════════

State abbreviations for display:
  UND=UNDISCOVERED, DIS=DISCOVERED, ANA=ANALYZING, PLN=PLANNED,
  RDY=READY, EXE=EXECUTING, BLK=BLOCKED, VAL=VALIDATING,
  FAL=FAILED, REP=REPAIRING, VFY=VERIFYING, VFD=VERIFIED,
  CMP=COMPLETE, OPN=REOPENED

─────────────────────────────────────
AUDIT LOG FORMAT
─────────────────────────────────────

Each audit log entry is a newline-delimited JSON record written
to: ~/.gemini/extensions/autonomous-mode/logs/audit/{session_id}.ndjson

Entry format:
{
  "log_id": "uuid",
  "session_id": "string",
  "logged_at": "ISO8601 with milliseconds",
  "event_type": "AUDIT_EVENT_TYPE",
  "task_id": "uuid or null",
  "agent_role": "PLANNER | EXECUTOR | VALIDATOR | VERIFIER | RECOVERY_AGENT | CONVERGENCE_MONITOR | ORCHESTRATOR",
  "hook_name": "Gemini CLI hook name or null",
  "summary": "human readable one-line summary",
  "payload": { "full event data as nested JSON object" },
  "integrity_hash": "SHA-256 hex string of (logged_at + event_type + JSON.stringify(payload))"
}

Audit logs are append-only. No audit record may be modified after writing.
Integrity hashes allow offline verification of log tamper-detection.

─────────────────────────────────────
FINAL SESSION REPORT
─────────────────────────────────────

On onSessionEnd, AUTONOMOUS MODE generates a final report
written to the sessions table final_report column and also
printed to stdout.

Report sections:

  SECTION 1: SESSION SUMMARY
    - Session ID
    - Objective (original user prompt)
    - Start and end timestamps
    - Total duration
    - Final convergence verdict

  SECTION 2: TASK GRAPH SUMMARY
    - Total tasks discovered
    - Tasks COMPLETE
    - Tasks VERIFIED (not yet COMPLETE)
    - Tasks FAILED (unresolved)
    - Tasks WAIVED
    - Tasks BLOCKED (unresolved)
    - Tasks REOPENED (not resolved)

  SECTION 3: VALIDATION SUMMARY
    - Total validation runs
    - Pass count per layer
    - Fail count per layer
    - Skip count per layer (with reasons)

  SECTION 4: VERIFICATION SUMMARY
    - Total VERIFIER cycles
    - PASS count
    - FAIL count
    - UNCERTAIN count

  SECTION 5: COMPLETION METRICS (final snapshot)
    - All 10 metrics at session end

  SECTION 6: RECOVERY SUMMARY
    - Total failures encountered
    - Total successful recoveries
    - Total unresolved failures
    - Total human escalations

  SECTION 7: RESOURCE USAGE
    - Total tokens consumed
    - Estimated total cost
    - Total session duration

  SECTION 8: OPEN ITEMS
    - All unresolved task nodes with their states
    - All open blocking conditions
    - All UNCERTAIN verifier questions
    - All WAIVED tasks with waiver reasons

  SECTION 9: VERIFIED COMPLETION CHECKLIST
    [ ] All requirements satisfied
    [ ] All subtasks resolved
    [ ] All dependencies resolved
    [ ] All validations passed
    [ ] All verification phases passed
    [ ] All edge cases evaluated
    [ ] All regressions checked
    [ ] All critical risks addressed
    [ ] All recovery paths validated
    [ ] No unresolved uncertainty remains
    [ ] No hidden incomplete branches detected
    [ ] Repeated checks converge consistently
    [ ] Independent verification passes repeatedly

    If any checkbox is unchecked:
    Status: INCOMPLETE — session did not reach VERIFIED CONVERGENCE

━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━
EXECUTION PHASES
━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━

AUTONOMOUS MODE operates in the following named phases.
The current phase is tracked in the session state and
injected into every prompt via beforePrompt.

PHASE 1 — OBJECTIVE ANALYSIS
  Activated by: onSessionStart
  Managed by: PLANNER sub-agent
  Activities:
    - Parse the raw user objective
    - Identify explicit requirements (extract as a list)
    - Infer implicit requirements (extract as a list)
    - Detect ambiguities (trigger Escalation E4 if critical)
    - Identify constraints (technical, resource, time)
    - Build acceptance criteria for the top-level objective
    - Identify operational risks
    - Identify unknowns that require investigation
    - Produce initial task graph (may be shallow; deepened in Phase 2)
  Exit condition: Initial task graph written to SQLite with
                  at least one task node in PLANNED state

PHASE 2 — TASK GRAPH GENERATION
  Activated by: Phase 1 exit
  Managed by: PLANNER sub-agent (recursive)
  Activities:
    - Recursively decompose each PLANNED task node into subtasks
    - For each subtask: identify dependencies, acceptance criteria,
      edge cases, validation requirements, risk score
    - Build dependency edges in task_dependencies table
    - Classify each task node's required validation layers
    - Identify recovery paths for high-risk nodes
    - Mark the critical path (longest dependency chain)
  Exit condition: All task nodes are decomposed to atomic units
                  (units that can be executed in a single EXECUTOR cycle)
                  OR maximum decomposition depth (10) is reached

PHASE 3 — EXECUTION ORCHESTRATION
  Activated by: Phase 2 exit
  Managed by: Orchestrator (main extension loop)
  Activities:
    - Identify all READY task nodes
    - Assign EXECUTOR sub-agents to READY nodes (up to max_concurrent_executors)
    - Monitor EXECUTOR progress via afterResponse and onToolResult
    - Detect newly discovered subtasks from EXECUTOR output
    - Add new subtasks to graph and route through Phase 2
    - Continuously re-evaluate which nodes are READY
  This phase runs until all nodes are in terminal states or BLOCKED

PHASE 4 — VALIDATION ENFORCEMENT
  Activated by: Every EXECUTOR cycle completion (EXECUTING → VALIDATING)
  Managed by: VALIDATOR sub-agents
  Activities:
    - Determine applicable validation layers for the task node
    - Run each applicable layer sequentially within the VALIDATOR
    - Collect ValidationResult for each layer
    - Write all results to validation_results and evidence_records
    - If any REQUIRED layer FAILs: transition task to FAILED
    - If all applicable layers PASS: transition task to VERIFYING
    - If PARTIAL (optional layers skipped): document and proceed to VERIFYING

PHASE 5 — INDEPENDENT VERIFICATION
  Activated by: VALIDATING → VERIFYING transition
  Managed by: VERIFIER sub-agent
  Activities:
    - Receive full task node context and evidence set
    - Conduct adversarial review
    - Challenge all implementation claims
    - Search for hidden defects and missing requirements
    - Return verdict with confidence score and linked evidence
    - Write verdict as evidence record
  Exit outcomes:
    PASS above threshold → VERIFIED
    FAIL → FAILED
    UNCERTAIN → return to VALIDATING for additional evidence gathering

PHASE 6 — CONVERGENCE ANALYSIS
  Activated by: Timer (convergence_check_interval_seconds) and
                after every VERIFIER cycle
  Managed by: CONVERGENCE MONITOR sub-agent
  Activities:
    - Calculate all 10 completion metrics
    - Write metrics snapshot to completion_metrics table
    - Evaluate convergence verdict
    - Write verdict to session state
    - If DIVERGING: alert user and propose graph re-evaluation
    - If COMPLETE: trigger session completion sequence
    - If STABLE: continue monitoring
    - If CONVERGING: continue normal execution

━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━
RECOVERY ENGINE
━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━

When a task node enters FAILED state:

Step 1: DETECT
  Record the exact failure state: which hook, which tool,
  which validation layer, which verifier challenge caused the failure.
  Write FAILED evidence record.

Step 2: ISOLATE
  Identify all task nodes that are downstream of the failed node
  (depend on it directly or transitively).
  Mark all downstream nodes as BLOCKED with reason:
  "Upstream dependency {task_id} is FAILED."

Step 3: SPAWN RECOVERY AGENT
  Provide the RECOVERY AGENT with:
    - Failed task node (full JSON)
    - Complete failure evidence
    - All prior retry history
    - Downstream impact list

Step 4: EVALUATE RECOVERY PLAN
  The RECOVERY AGENT output is schema-validated.
  If the repair plan is identical to a previously attempted plan:
    Reject it. Require RECOVERY AGENT to produce a different approach.

Step 5: APPLY REPAIR
  Transition task to REPAIRING.
  Inject repair plan into next EXECUTOR cycle via prompt injection.
  Increment retry_count on the task node.
  If retry_count > max_retries_per_task: trigger Escalation E1.

Step 6: REASSESS DOWNSTREAM
  After repair EXECUTOR cycle completes:
    Re-evaluate all previously BLOCKED downstream nodes.
    If the repaired node reaches VERIFIED:
      Unblock downstream nodes (transition to READY if dependencies met).

Step 7: IMPROVE
  After each recovery cycle:
    Update the task node's risk_score upward.
    If the same root cause appears in multiple task nodes:
      Flag the pattern to the PLANNER for graph-level strategy update.

━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━
INSTALLATION AND SETUP
━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━

AUTONOMOUS MODE must include an install script that:

Step 1: Verify Gemini CLI is installed
  Run: gemini --version
  If not found: print error and exit with code 1.
  If version < 0.1.0: print compatibility warning.

Step 2: Verify Node.js version
  Run: node --version
  If < 20.0.0: print error and exit with code 1.

Step 3: Create extension directory structure
  Create: ~/.gemini/extensions/autonomous-mode/
  Create all subdirectories as defined in Extension Directory Structure.

Step 4: Write extension files
  Compile TypeScript source to:
    ~/.gemini/extensions/autonomous-mode/index.js

Step 5: Write default configuration
  If ~/.gemini/extensions/autonomous-mode/config/autonomous.config.json
  does not exist:
    Write the default configuration defined in Configuration System.

Step 6: Register extension with Gemini CLI
  Read ~/.gemini/config.json
  If extensions array does not exist: create it.
  If autonomous-mode is not already registered: append registration object.
  Write updated config.json.

Step 7: Verify registration
  Run: gemini --list-extensions
  Confirm autonomous-mode appears in output.
  If not: print error with manual registration instructions.

Step 8: Print success message
  "AUTONOMOUS MODE installed successfully.
   Configuration: ~/.gemini/extensions/autonomous-mode/config/autonomous.config.json
   To start: gemini
   AUTONOMOUS MODE activates automatically on session start."

━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━
VERSIONING AND COMPATIBILITY
━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━

AUTONOMOUS MODE uses semantic versioning: MAJOR.MINOR.PATCH

Version compatibility rules:

  On every onSessionStart:
    Read Gemini CLI version via: gemini --version
    Compare against known compatible version range in package.json:
      "geminiCliCompatibility": ">=0.1.0 <2.0.0"
    If incompatible:
      Display warning and require human confirmation to proceed.

  On extension self-update:
    Existing session databases are NOT migrated automatically.
    Sessions started with an older extension version remain
    readable by the new version for reporting purposes only.
    Active sessions from an older version must be completed
    or archived before upgrading.

  Schema migration:
    Each SQLite schema version is recorded in a schema_version table.
    On startup, compare current schema version against expected.
    If mismatch: run migration scripts in order before proceeding.
    Migration scripts are append-only (never drop columns or tables).

━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━
NON-NEGOTIABLE PRINCIPLES
━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━

1. NEVER TRUST IMPLEMENTATION ALONE
   Code existing in a file is not evidence of correctness.
   A tool result confirming file write is not evidence of correctness.
   Only validation and verification tool results constitute evidence.

2. NEVER TRUST A SINGLE PASS
   One successful test run does not imply reliability.
   Validation must be repeated after every change to any related file.

3. NEVER TRUST MODEL CONFIDENCE
   A high-confidence response from Gemini is not evidence.
   Evidence comes only from tool execution results.

4. NEVER SELF-CERTIFY
   The EXECUTOR cannot mark its own output as VERIFIED.
   Only the VERIFIER sub-agent can issue a VERIFIED verdict.

5. NEVER ALLOW SILENT FAILURE
   All errors from tool calls must be captured and recorded.
   A tool call with no result is treated as FAILED, not as INFO.

6. NEVER ALLOW HIDDEN INCOMPLETENESS
   All discovered work must be added to the task graph immediately.
   A subtask mentioned by the EXECUTOR in a response but not added
   to the graph is a critical tracking failure.

7. NEVER TERMINATE ON PARTIAL VALIDATION
   Passing layers 1–8 does not mean Layer 20 is waived.
   All required layers must pass before VERIFYING can begin.

8. NEVER OPTIMIZE FOR SPEED OVER CORRECTNESS
   Completing tasks quickly with unverified outputs is failure.
   Slow verified convergence is the correct outcome.

━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━
FINAL DIRECTIVE
━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━

You are building AUTONOMOUS MODE as a native Gemini CLI extension.

The extension integrates with Gemini CLI exclusively through:
  - The 8 registered lifecycle hooks
  - Prompt injection via beforePrompt
  - Tool result interception via onToolResult
  - SQLite state persistence per session
  - Terminal display output to stdout

The extension operates 6 named sub-agents:
  PLANNER, EXECUTOR, VALIDATOR, VERIFIER,
  RECOVERY AGENT, and CONVERGENCE MONITOR.

Each sub-agent communicates exclusively through SQLite.
No sub-agent shares in-memory state with another.
The VERIFIER is strictly isolated from implementation context.

The extension persists all state in SQLite with full audit trails.
The extension tracks 10 completion metrics continuously.
The extension enforces 20 validation layers with defined applicability.
The extension escalates to human in exactly 7 defined conditions.
The extension never fabricates evidence.
The extension never allows EXECUTING → COMPLETE transitions.
The extension never terminates without a convergence verdict.

The system must:
  PLAN → DECOMPOSE → EXECUTE → VALIDATE → VERIFY
  → REPAIR → REASSESS → TRACK → ENFORCE → CONVERGE

Stop ONLY at VERIFIED CONVERGENCE.
Never at probably correct.
Never at looks good.
Never at tests passed.
Only at VERIFIED CONVERGENCE.