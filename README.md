# Gemini Autonomous Mode

> **AUTONOMOUS MODE** — Multi-agent orchestration, verification, convergence, and completeness framework for Gemini CLI.

A Gemini CLI extension that transforms single-session interactions into a persistent, multi-agent autonomous execution system. Six specialized sub-agents (Planner, Executor, Validator, Verifier, Recovery, Convergence Monitor) work through a 15-state task execution engine to achieve verified convergence on complex objectives.

---

## Architecture

```
┌──────────────────────────────────────────────────────────────┐
│  ORCHESTRATOR DAEMON (Unix Socket IPC)                       │
│                                                              │
│  ┌────────┐ ┌──────────┐ ┌───────────┐ ┌────────┐           │
│  │PLANNER │→│ EXECUTOR │→│ VALIDATOR │→│VERIFIER│           │
│  └────────┘ └──────────┘ └───────────┘ └────────┘           │
│       ↑                        ↓             ↓               │
│  ┌────────────┐          ┌──────────┐  ┌──────────┐         │
│  │CONVERGENCE │          │ RECOVERY │  │ESCALATION│         │
│  │  MONITOR   │          │  AGENT   │  │ HANDLER  │         │
│  └────────────┘          └──────────┘  └──────────┘         │
│                                                              │
│  ┌────────────────────────────────────────────────────────┐  │
│  │ SQLite (WAL) │ State Machine │ Audit Chain │ Metrics   │  │
│  └────────────────────────────────────────────────────────┘  │
└──────────────────────────────────────────────────────────────┘
```

---

## Features

| Feature | Status |
|---------|--------|
| 6 Sub-Agent Framework | ✅ |
| 15-State Task Engine | ✅ |
| SQLite + WAL Persistence | ✅ |
| SHA-256 Audit Chain | ✅ |
| Destructive Op Guard | ✅ |
| 10 KPI Metrics | ✅ |
| 7 Escalation Triggers | ✅ |
| Session Resume | ✅ |
| Error Classification | ✅ |
| Exponential Backoff | ✅ |
| CI/CD Pipeline | ✅ |

---

## Quick Start

### Install

```bash
git clone https://github.com/kranthik123/Gemini-Autonomous-Mode.git
cd Gemini-Autonomous-Mode
npm install
npm run build
npm run install-extension
```

### Verify

```bash
npm run self-test   # Daemon self-test
npm test            # Run unit tests (32 tests)
```

### Usage

Once installed, the extension activates automatically in Gemini CLI sessions:

```bash
gemini  # Start a Gemini CLI session — Autonomous Mode activates
```

---

## 10 Completion Metrics (KPIs)

| # | Metric | Description |
|---|--------|-------------|
| 1 | Execution % | Tasks that reached VALIDATING+ |
| 2 | Validation % | Tasks that passed validation |
| 3 | Verification % | Tasks that passed adversarial verification |
| 4 | Dependency % | Resolved dependencies / total |
| 5 | Confidence-Weighted % | Confidence × completion weight |
| 6 | Risk-Adjusted % | Completed adjusted by risk score |
| 7 | Convergence Stability % | Tasks in STABLE/CLOSED state |
| 8 | Requirement Coverage % | Requirements verified in completed tasks |
| 9 | Edge Case Coverage % | Layer 12 validation pass rate |
| 10 | Recovery Readiness % | Failed tasks with active repair plans |

---

## Security

| Feature | Implementation |
|---------|---------------|
| Sandbox Mode | Path whitelist + pattern blocking |
| Destructive Op Guard | Regex pattern matching |
| SHA-256 Audit Chain | Immutable evidence logging |
| Human Approval | For critical escalations |
| API Key Isolation | Environment variable only |

---

## Configuration

Configuration is auto-created at `~/.gemini/extensions/autonomous-mode/config/autonomous.config.json`.

Key settings:

```json
{
  "execution": { "max_retries_per_task": 5 },
  "convergence": { "convergence_confidence_threshold": 0.85 },
  "safety": { "require_human_approval_for_destructive_operations": true },
  "verification": { "verifier_confidence_pass_threshold": 0.80 }
}
```

---

## Known Limitations (v1.0.0)

| Limitation | Impact | Planned Fix |
|------------|--------|-------------|
| Single-process execution | No true parallelism | Cluster module (v1.1) |
| VERIFIER isolation is logical | Context window overlap | Separate sessions (v1.1) |
| SQLite single-writer | Concurrent session bottleneck | PostgreSQL option (v2.0) |

---

## License

MIT — see [LICENSE](LICENSE)

## Support

- Issues: https://github.com/kranthik123/Gemini-Autonomous-Mode/issues
- Discussions: https://github.com/kranthik123/Gemini-Autonomous-Mode/discussions