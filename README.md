<p align="center">
  <img src="https://img.shields.io/badge/Gemini_CLI-Extension-4285F4?style=for-the-badge&logo=google&logoColor=white" alt="Gemini CLI Extension"/>
  <img src="https://img.shields.io/badge/TypeScript-5.7+-3178C6?style=for-the-badge&logo=typescript&logoColor=white" alt="TypeScript"/>
  <img src="https://img.shields.io/badge/Node.js-20+-339933?style=for-the-badge&logo=node.js&logoColor=white" alt="Node.js"/>
  <img src="https://img.shields.io/badge/SQLite-WAL_Mode-003B57?style=for-the-badge&logo=sqlite&logoColor=white" alt="SQLite"/>
  <img src="https://img.shields.io/badge/License-MIT-yellow?style=for-the-badge" alt="MIT License"/>
</p>

# 🤖 Gemini Autonomous Mode

**A persistent orchestration, verification, and convergence framework that transforms Gemini CLI into a long-horizon autonomous execution system.**

> **Stop ONLY at Verified Convergence** — not at "looks done," not at "probably works," but at mathematically verified, evidence-backed completion.

---

## 📋 Table of Contents

- [The Problem](#-the-problem)
- [The Solution](#-the-solution)
- [Key Features](#-key-features)
- [Architecture](#-architecture)
- [Installation](#-installation)
- [Quick Start](#-quick-start)
- [Usage Examples](#-usage-examples)
- [Configuration](#-configuration)
- [How It Works](#-how-it-works)
- [Project Structure](#-project-structure)
- [Development](#-development)
- [FAQ](#-faq)
- [License](#-license)

---

## 🔍 The Problem

When using AI coding assistants for complex, multi-step tasks, you encounter three fundamental failure modes:

### 1. Premature Completion
The AI declares "Done!" after implementing 3 out of 7 requirements because it lost track of the full scope. You're left manually checking what was missed.

### 2. Verification Theater
The AI says "I've tested everything and it works" — but it hasn't actually run any tests, or it ran them once, saw a failure, and moved on hoping you wouldn't notice. Claims without evidence.

### 3. Context Collapse
For tasks spanning 20+ files and multiple phases, the AI loses context mid-way through. It forgets earlier decisions, contradicts its own plan, or starts solving the wrong problem entirely.

**The result?** You spend more time babysitting the AI than you would doing the work yourself. What should be a 30-minute autonomous task turns into a 2-hour supervisory session.

---

## 💡 The Solution

**AUTONOMOUS MODE** is a Gemini CLI extension that wraps every session in a persistent, state-tracked orchestration layer. It doesn't just ask the AI to "keep going" — it implements a formal verification pipeline that guarantees completeness.

Think of it as a **project manager** that sits between you and Gemini, ensuring:

- Every task is tracked from discovery through verified completion
- Every claim is backed by tool-call evidence (not just AI assertions)
- The system never stops until ALL tasks pass a 20-layer validation pipeline
- If something fails, it automatically recovers — or escalates to you with clear options

```
┌──────────────────────────────────────────────────────────┐
│                   WITHOUT AUTONOMOUS MODE                 │
│                                                           │
│  You: "Build a REST API with auth, tests, and docs"      │
│  AI:  *builds 60% of it* "Done! Let me know if you       │
│        need anything else."                               │
│  You: "What about the auth middleware?"                   │
│  AI:  "Oh right, let me add that..."                      │
│  You: "And the tests?"                                    │
│  AI:  "Sure, adding those now..."                         │
│  You: "These tests don't actually run..."                 │
│  AI:  "Let me fix that..."                                │
│        ... 45 minutes of back-and-forth later ...         │
└──────────────────────────────────────────────────────────┘

┌──────────────────────────────────────────────────────────┐
│                    WITH AUTONOMOUS MODE                    │
│                                                           │
│  You: "Build a REST API with auth, tests, and docs"      │
│  AUTONOMOUS MODE:                                         │
│    ├── PLANNER → Decomposes into 12 tasks + deps         │
│    ├── EXECUTOR → Implements each task                    │
│    ├── VALIDATOR → 20-layer validation per task           │
│    ├── VERIFIER → Adversarial verification (isolated)     │
│    ├── RECOVERY → Auto-fixes failures                     │
│    └── CONVERGENCE MONITOR → "All 10 metrics at 100%"    │
│                                                           │
│  ✅ VERIFIED CONVERGENCE — 12/12 tasks complete           │
└──────────────────────────────────────────────────────────┘
```

---

## ✨ Key Features

| Feature | Description |
|---------|-------------|
| **6-Agent Architecture** | PLANNER, EXECUTOR, VALIDATOR, VERIFIER, RECOVERY, and CONVERGENCE MONITOR work as specialized sub-agents |
| **20-Layer Validation Pipeline** | From syntax checks to edge case coverage — every task passes through 20 verification layers |
| **10 Completion Metrics** | Execution %, Validation %, Verification %, Dependency %, Confidence-Weighted %, Risk-Adjusted %, and more |
| **Immutable Audit Log** | SHA-256 hash-chained audit trail — no evidence can be fabricated or altered |
| **Anti-Hallucination Guards** | Claims without tool-call evidence are automatically rejected |
| **7-Step Recovery Engine** | Detect → Isolate → Spawn Recovery Agent → Evaluate Plan → Apply Repair → Reassess → Improve |
| **7 Escalation Triggers** | Retry limits, verifier uncertainty, cost budgets, destructive ops — each with clear human-in-the-loop options |
| **Crash Recovery** | Sessions persist to SQLite. Interrupted sessions resume exactly where they left off |
| **Safety Guards** | Destructive operations (`rm -rf`, `DROP TABLE`, etc.) are blocked until human approval |
| **Real-Time Progress Display** | Terminal tree view with color-coded task states and progress bars for all 10 metrics |

---

## 🏗️ Architecture

```
                          ┌─────────────────────┐
                          │     Gemini CLI       │
                          └──────────┬──────────┘
                                     │
          ┌──────────────────────────┼──────────────────────────┐
          │                          │                          │
   ┌──────▼──────┐           ┌──────▼──────┐           ┌──────▼──────┐
   │ BeforeAgent  │           │  BeforeTool  │           │  AfterTool   │
   │ (context     │           │  (safety     │           │  (evidence   │
   │  injection)  │           │   guards)    │           │   capture)   │
   └──────┬──────┘           └──────┬──────┘           └──────┬──────┘
          │                          │                          │
          └──────────────────────────┼──────────────────────────┘
                                     │ Unix Socket IPC
                          ┌──────────▼──────────┐
                          │  Orchestrator Daemon │
                          │  ┌────────────────┐  │
                          │  │   Scheduler    │  │
                          │  │   State Machine│  │
                          │  │   13 states    │  │
                          │  │   31 transitions│ │
                          │  └────────┬───────┘  │
                          └───────────┼──────────┘
                                      │
                    ┌─────────────────┼─────────────────┐
                    │                 │                 │
              ┌─────▼─────┐   ┌──────▼──────┐   ┌─────▼─────┐
              │  SQLite DB │   │  Sub-Agents  │   │  Metrics  │
              │  (8 tables)│   │  (6 roles)   │   │ Calculator│
              │  WAL mode  │   │              │   │ (10 KPIs) │
              └────────────┘   └──────────────┘   └───────────┘
```

### Sub-Agent Roles

| Agent | Role | Isolation |
|-------|------|-----------|
| **PLANNER** | Decomposes objectives into a task DAG with dependencies | Full context |
| **EXECUTOR** | Implements individual tasks using tools | Task-scoped |
| **VALIDATOR** | Runs the 20-layer validation checklist | Post-execution |
| **VERIFIER** | Adversarial verification — tries to break the implementation | **Isolated from EXECUTOR history** |
| **RECOVERY** | Root cause analysis and repair planning for failures | Failure-scoped |
| **CONVERGENCE MONITOR** | Evaluates session-wide progress across all 10 metrics | Session-scoped |

---

## 📦 Installation

### Prerequisites

- [Gemini CLI](https://geminicli.com/docs/get-started/installation/) (v0.1.0+)
- [Node.js](https://nodejs.org/) 20+ LTS
- npm 9+

### Option 1: Install from GitHub (Recommended)

```bash
gemini extensions install https://github.com/kranthik123/Gemini-Autonomous-Mode
```

### Option 2: Local Development

```bash
# Clone the repository
git clone https://github.com/kranthik123/Gemini-Autonomous-Mode.git
cd Gemini-Autonomous-Mode

# Install dependencies
npm install

# Build the TypeScript source
npm run build

# Link to Gemini CLI for local development
gemini extensions link .
```

### Verify Installation

```bash
# Run the self-test
node dist/orchestrator/daemon.js --self-test
# Expected output: [AUTONOMOUS MODE] Self-test: OK

# Check that the extension is loaded
gemini
# Then type: /extensions list
```

---

## 🚀 Quick Start

Once installed, AUTONOMOUS MODE activates automatically in every Gemini CLI session. Simply start Gemini and give it a complex task:

```bash
gemini
```

Then provide your objective:

```
Build a complete Express.js REST API for a todo application with:
- CRUD endpoints for todos
- JWT authentication middleware
- Input validation with Zod
- Unit tests with Jest (>80% coverage)
- API documentation with Swagger/OpenAPI
- Error handling middleware
- Rate limiting
```

AUTONOMOUS MODE will automatically:
1. **Decompose** the objective into individual tasks with dependencies
2. **Execute** each task in dependency order
3. **Validate** each task against the 20-layer pipeline
4. **Verify** the implementation adversarially
5. **Recover** from any failures automatically
6. **Report** final status with a verified convergence checklist

---

## 📚 Usage Examples

### Example 1: Full-Stack Feature Implementation

```
Add a real-time notifications system to the existing Next.js app:
- WebSocket server with Socket.io
- PostgreSQL table for notification storage
- React notification bell component with unread count
- Push notification support via Web Push API
- Email digest fallback for offline users
- Integration tests for all notification pathways
```

**What AUTONOMOUS MODE does differently:** Instead of implementing the WebSocket server and forgetting about the email digest, the PLANNER creates a task DAG with all 6 requirements. The VERIFIER independently confirms each pathway works. The CONVERGENCE MONITOR tracks all 10 completion metrics until every requirement is verified.

---

### Example 2: Codebase Refactoring

```
Refactor the monolithic utils.js (2400 lines) into a modular architecture:
- Split into domain-specific modules (auth, validation, formatting, etc.)
- Update all 47 import sites across the codebase
- Maintain backward compatibility with a re-export barrel file
- Ensure zero test regressions
- Update JSDoc documentation for all public APIs
```

**Why this is hard without AUTONOMOUS MODE:** Refactoring across 47 files is exactly the kind of task where AI loses track of context. AUTONOMOUS MODE's persistent SQLite state ensures every import site is tracked, validated, and verified — even across context window resets.

---

### Example 3: Bug Investigation and Fix

```
Investigate and fix the intermittent 500 errors in the /api/payments endpoint:
- Analyze the last 30 days of error logs
- Identify the root cause
- Implement a fix with proper error handling
- Add regression tests that reproduce the original failure
- Verify the fix doesn't introduce new issues
- Document the root cause and fix in CHANGELOG.md
```

**The VERIFIER advantage:** After the EXECUTOR implements the fix, the VERIFIER agent (which has NO access to the EXECUTOR's reasoning) independently attempts to reproduce the original error and verify the fix. This adversarial approach catches "fixes" that only work by coincidence.

---

### Example 4: CI/CD Pipeline Setup

```
Set up a complete CI/CD pipeline for this Python project:
- GitHub Actions workflow for lint, test, build
- Docker multi-stage build with security scanning
- Automated version bumping with semantic-release
- Staging and production deployment targets
- Slack notifications for build status
- Branch protection rules documentation
```

---

### Example 5: Database Migration

```
Migrate the application from MongoDB to PostgreSQL:
- Design the relational schema from existing document structures
- Write migration scripts with rollback support
- Update all 23 data access functions in the repository layer
- Maintain API contract compatibility (no breaking changes)
- Performance benchmark: queries must be within 10% of original
- Update all seed data and test fixtures
```

---

### Example 6: Security Audit and Remediation

```
Perform a comprehensive security audit of this Node.js application:
- Check all dependencies for known CVEs
- Audit authentication and session management
- Review input validation and SQL injection vectors
- Check for XSS vulnerabilities in templates
- Verify CORS and CSP configurations
- Fix all identified issues with severity >= MEDIUM
- Generate a security report with before/after status
```

---

## ⚙️ Configuration

AUTONOMOUS MODE works out-of-the-box with sensible defaults. For advanced users, create a configuration file:

```bash
# Location: ~/.gemini/extensions/autonomous-mode/autonomous.config.json
```

```json
{
  "convergence": {
    "convergence_confidence_threshold": 0.95,
    "max_convergence_attempts": 50
  },
  "safety": {
    "require_human_approval_for_destructive_operations": true,
    "destructive_operation_patterns": [
      "rm -rf", "DROP TABLE", "DELETE FROM", "format c:",
      "git push --force", "truncate", "destroy"
    ]
  },
  "escalation": {
    "max_task_retries": 3,
    "token_budget_total": 2000000,
    "cost_budget_usd": 50.00
  },
  "execution": {
    "max_concurrent_tasks": 1,
    "backoff_initial_ms": 1000,
    "backoff_max_ms": 60000,
    "backoff_multiplier": 2.0
  }
}
```

### Key Configuration Options

| Option | Default | Description |
|--------|---------|-------------|
| `convergence_confidence_threshold` | `0.95` | Minimum confidence score (0-1) for task completion |
| `max_convergence_attempts` | `50` | Maximum turns before forced escalation |
| `max_task_retries` | `3` | Retries before escalating a failed task to human |
| `require_human_approval_for_destructive_operations` | `true` | Block `rm -rf`, `DROP TABLE`, etc. without approval |
| `token_budget_total` | `2,000,000` | Maximum tokens per session |
| `cost_budget_usd` | `50.00` | Maximum estimated cost per session |

---

## 🔬 How It Works

### The 20-Layer Validation Pipeline

Every task passes through these validation layers (layers are skipped if not applicable to the file type):

| Layer | Name | What It Checks |
|-------|------|----------------|
| 1 | Syntax & Parse | Code compiles/parses without errors |
| 2 | Static Analysis | Linter warnings, type errors |
| 3 | Unit Test Execution | All unit tests pass |
| 4 | Integration Test Execution | Cross-module tests pass |
| 5 | Code Review Checklist | Style, naming, documentation |
| 6 | Security Scan | Known vulnerabilities, secrets |
| 7 | Performance Baseline | No regressions vs. baseline |
| 8 | Dependency Check | No broken/circular dependencies |
| 9 | API Contract Compliance | Endpoints match specification |
| 10 | Schema Validation | DB/config schemas are valid |
| 11 | Accessibility Check | WCAG compliance for UI changes |
| 12 | Edge Case Coverage | Boundary conditions tested |
| 13 | Error Handling | All error paths have handlers |
| 14 | Logging & Observability | Proper logging in place |
| 15 | Documentation | README, JSDoc, API docs updated |
| 16 | Backward Compatibility | No breaking changes |
| 17 | Environment Parity | Works in dev, staging, prod |
| 18 | Rollback Safety | Changes can be safely reverted |
| 19 | Cross-Platform | Works on Linux, macOS, Windows |
| 20 | Final Smoke Test | End-to-end sanity check |

### The 10 Completion Metrics

| Metric | Formula |
|--------|---------|
| **Execution %** | Tasks past EXECUTING / Total tasks |
| **Validation %** | Tasks past VALIDATING / Total tasks |
| **Verification %** | Tasks past VERIFYING / Total tasks |
| **Dependency %** | Resolved deps / Total deps |
| **Confidence-Weighted %** | Σ(confidence × weight) / Total |
| **Risk-Adjusted %** | Completed adjusted by risk score |
| **Convergence Stability %** | Stable/Closed tasks / Total |
| **Requirement Coverage %** | Covered reqs / Total reqs |
| **Edge Case Coverage %** | Layer 12 PASS / Total |
| **Recovery Readiness %** | Recovering / Failed |

### The 13-State Execution Engine

```
UNDISCOVERED → DISCOVERED → ANALYZING → PLANNED → READY →
EXECUTING → VALIDATING → VERIFYING → COMPLETE

                        ↓ (on failure)
                      FAILED → REPAIRING → READY (retry)
                        ↓ (on retry limit)
                      ESCALATED → WAIVED (human decision)
```

---

## 📂 Project Structure

```
Gemini-Autonomous-Mode/
├── gemini-extension.json        # Extension manifest (name, version, context)
├── hooks/
│   └── hooks.json               # Hook definitions (per Gemini CLI spec)
├── GEMINI.md                    # Context file injected into every session
├── package.json                 # Node.js manifest
├── tsconfig.json                # TypeScript configuration
├── scripts/
│   └── install.sh               # Automated installer
└── src/
    ├── agents/                  # 6 sub-agent implementations
    │   ├── contracts.ts         # I/O interfaces for all agents
    │   ├── base-agent.ts        # Abstract base with prompt/parse/retry
    │   ├── planner.ts           # Objective → task DAG decomposition
    │   ├── executor.ts          # Implementation driver
    │   ├── validator.ts         # 20-layer validation runner
    │   ├── verifier.ts          # Adversarial verification (isolated)
    │   ├── recovery-agent.ts    # Root cause analysis + repair
    │   └── convergence-monitor.ts
    ├── config/
    │   ├── defaults.ts          # Full config interface + defaults
    │   └── loader.ts            # Config loading + directory init
    ├── db/
    │   ├── schema.ts            # 8-table SQLite schema
    │   ├── connection.ts        # Connection factory + migrations
    │   └── repositories/        # Data access layer
    │       ├── session-repo.ts
    │       ├── task-repo.ts     # State machine enforcement
    │       ├── evidence-repo.ts # Anti-fabrication guards
    │       ├── validation-repo.ts
    │       ├── metrics-repo.ts
    │       └── audit-repo.ts   # SHA-256 hash chain
    ├── display/
    │   └── renderer.ts          # Terminal tree + progress bars
    ├── escalation/
    │   └── handler.ts           # 7 escalation triggers (E1-E7)
    ├── hooks/                   # Thin IPC hook scripts
    │   ├── ipc-client.ts        # Shared Unix socket client
    │   ├── session-start.ts
    │   ├── session-end.ts
    │   ├── before-agent.ts
    │   ├── after-agent.ts
    │   ├── before-tool.ts
    │   └── after-tool.ts
    ├── metrics/
    │   ├── calculator.ts        # 10 completion metric formulas
    │   └── convergence.ts       # COMPLETE/STABLE/CONVERGING/DIVERGING
    ├── orchestrator/
    │   ├── daemon.ts            # Central daemon + socket server
    │   ├── state-machine.ts     # 13 states, 31 transitions
    │   └── scheduler.ts         # 9-step evaluation loop
    ├── recovery/
    │   └── engine.ts            # 7-step recovery flow
    ├── reporting/
    │   └── final-report.ts      # 9-section session report
    ├── safety/
    │   └── guards.ts            # Destructive op detection + budgets
    ├── session/
    │   └── manager.ts           # Create/resume/pause lifecycle
    └── validation/
        ├── layer-registry.ts    # 20 validation layers
        ├── applicability.ts     # Layer applicability engine
        ├── runner.ts            # Validation execution
        └── evidence.ts          # Evidence classification
```

---

## 🛠️ Development

### Building from Source

```bash
# Install dependencies
npm install

# Build
npm run build

# Watch mode for development
npm run dev

# Run self-test
node dist/orchestrator/daemon.js --self-test
```

### Linking for Local Development

```bash
# Link to your Gemini CLI installation
gemini extensions link .

# Changes to TypeScript require rebuild:
npm run build

# Restart Gemini CLI to pick up changes
```

### Project Scripts

| Script | Command | Description |
|--------|---------|-------------|
| `build` | `npm run build` | Compile TypeScript to `dist/` |
| `dev` | `npm run dev` | Watch mode — auto-rebuild on changes |
| `start` | `npm run start` | Start the orchestrator daemon directly |
| `clean` | `npm run clean` | Remove `dist/` directory |
| `test` | `npm run test` | Run test suite |

---

## ❓ FAQ

<details>
<summary><strong>Does this replace Gemini CLI's built-in plan mode?</strong></summary>

No. AUTONOMOUS MODE complements plan mode by adding persistent state tracking, formal verification, and crash recovery. Plan mode handles single-turn planning; AUTONOMOUS MODE handles multi-turn autonomous execution with guaranteed convergence.
</details>

<details>
<summary><strong>Will this use more API tokens?</strong></summary>

Yes — autonomous operation requires additional turns for validation and verification. The extension includes configurable token and cost budgets with automatic escalation when limits are approached. The tradeoff is that you get verified, complete results instead of partial implementations that require manual rework.
</details>

<details>
<summary><strong>Can I use this with Gemini CLI's headless mode?</strong></summary>

Yes. AUTONOMOUS MODE is designed to work with headless mode for CI/CD pipelines and automated workflows. The orchestrator daemon persists state to SQLite, so it doesn't require an interactive terminal.
</details>

<details>
<summary><strong>What happens if my session crashes mid-task?</strong></summary>

AUTONOMOUS MODE automatically detects interrupted sessions on the next startup. Tasks that were in transient states (EXECUTING, VALIDATING, VERIFYING) are safely reset to READY and re-executed. No work is lost — the SQLite database with WAL mode ensures atomic persistence.
</details>

<details>
<summary><strong>How does the adversarial verifier work?</strong></summary>

The VERIFIER agent operates in a completely isolated context — it has NO access to the EXECUTOR's reasoning, approach, or intermediate steps. It only sees the task requirements and the current state of the codebase. This ensures that verification is genuinely independent, not just a rubber stamp of the executor's claims.
</details>

<details>
<summary><strong>Can I disable specific validation layers?</strong></summary>

Yes. The validation pipeline automatically skips layers that aren't applicable (e.g., accessibility checks for backend-only tasks). You can also configure which layers are required vs. advisory in the configuration file.
</details>

---

## 📄 License

This project is licensed under the MIT License — see the [LICENSE](LICENSE) file for details.

---

<p align="center">
  <strong>Built for developers who demand verified correctness, not just "looks good to me."</strong>
</p>