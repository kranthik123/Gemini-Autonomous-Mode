# Changelog

All notable changes to this project will be documented in this file.

## [1.0.0] - 2026-05-10

### Added
- **Core Engine**: 6 sub-agent implementations (Planner, Executor, Validator, Verifier, Recovery, Convergence Monitor)
- **State Machine**: 15-state execution engine with 31 permitted transitions and 5 forbidden transitions
- **Database**: SQLite with WAL mode, 8 tables, full repository layer, migration support
- **Orchestrator Daemon**: Unix domain socket server for hook communication
- **Hooks**: 6 Gemini CLI hooks (SessionStart, SessionEnd, BeforeAgent, AfterAgent, BeforeTool, AfterTool)
- **Safety Guards**: Destructive operation detection, sandbox enforcement, budget tracking, rate limiting
- **Escalation Handler**: 7 escalation triggers (E1-E7) with human-readable display
- **Metrics Calculator**: 10 KPI completion metrics
- **Display Renderer**: Terminal tree display with state colors
- **Configuration**: Full config schema with defaults, environment detection, deep merge
- **Error Handling**: 11-category error taxonomy with pattern-based classification
- **Crypto Utilities**: SHA-256 hashing for audit chain integrity
- **Backoff Utility**: Exponential backoff with jitter and automatic retry
- **Structured Logger**: Component-level logging with file output
- **Prompt Templates**: 6 machine-readable prompt templates for all sub-agents
- **Test Suite**: Unit tests for crypto, error classification, backoff, and database
- **CI/CD**: GitHub Actions pipeline for lint, build, test, and security scan
- **ESLint + Prettier**: Code quality and formatting configuration

### Known Limitations
- Single-process execution (no true parallelism)
- VERIFIER isolation is logical only (same context window)
- SQLite single-writer bottleneck on concurrent sessions
