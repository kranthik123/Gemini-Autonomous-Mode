/**
 * AUTONOMOUS MODE — Database Integration Tests
 *
 * Tests schema creation, CRUD operations, and 8-table verification.
 * Uses a temporary in-memory database.
 */

import { describe, it, before, after } from 'node:test';
import * as assert from 'node:assert/strict';
import Database from 'better-sqlite3';
import { CREATE_SCHEMA_SQL, SCHEMA_VERSION, PERMITTED_TRANSITIONS, FORBIDDEN_TRANSITIONS } from '../db/schema';

// ──────────────────────────────────────────
// Database Schema Tests
// ──────────────────────────────────────────

describe('Database Schema', () => {
  let db: Database.Database;

  before(() => {
    db = new Database(':memory:');
    db.pragma('journal_mode = WAL');
    db.pragma('foreign_keys = ON');
    db.exec(CREATE_SCHEMA_SQL);
    db.prepare(
      'INSERT INTO schema_version (version, applied_at) VALUES (?, ?)'
    ).run(SCHEMA_VERSION, new Date().toISOString());
  });

  after(() => {
    db.close();
  });

  it('should create all 9 tables (8 + schema_version)', () => {
    const tables = db.prepare(`
      SELECT name FROM sqlite_master
      WHERE type='table' AND name NOT LIKE 'sqlite_%'
      ORDER BY name
    `).all() as Array<{ name: string }>;

    const tableNames = tables.map((t) => t.name);

    assert.ok(tableNames.includes('schema_version'));
    assert.ok(tableNames.includes('sessions'));
    assert.ok(tableNames.includes('task_nodes'));
    assert.ok(tableNames.includes('task_dependencies'));
    assert.ok(tableNames.includes('evidence_records'));
    assert.ok(tableNames.includes('validation_results'));
    assert.ok(tableNames.includes('state_transitions'));
    assert.ok(tableNames.includes('completion_metrics'));
    assert.ok(tableNames.includes('audit_log'));
  });

  it('should insert and retrieve a session', () => {
    const sessionId = 'test-session-001';
    const now = new Date().toISOString();

    db.prepare(`
      INSERT INTO sessions (session_id, created_at, updated_at, status, raw_objective, config_snapshot, convergence_state)
      VALUES (?, ?, ?, ?, ?, ?, ?)
    `).run(sessionId, now, now, 'ACTIVE', 'Test objective', '{}', 'CONVERGING');

    const session = db.prepare('SELECT * FROM sessions WHERE session_id = ?').get(sessionId) as any;
    assert.ok(session);
    assert.equal(session.session_id, sessionId);
    assert.equal(session.status, 'ACTIVE');
    assert.equal(session.convergence_state, 'CONVERGING');
  });

  it('should insert and retrieve a task node', () => {
    const taskId = 'test-task-001';
    const now = new Date().toISOString();

    db.prepare(`
      INSERT INTO task_nodes (
        task_id, session_id, description, created_at, updated_at,
        execution_state, validation_state, verification_state,
        convergence_status, discovered_by
      ) VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?)
    `).run(taskId, 'test-session-001', 'Test task', now, now,
      'DISCOVERED', 'PENDING', 'PENDING', 'OPEN', 'PLANNER');

    const task = db.prepare('SELECT * FROM task_nodes WHERE task_id = ?').get(taskId) as any;
    assert.ok(task);
    assert.equal(task.task_id, taskId);
    assert.equal(task.execution_state, 'DISCOVERED');
    assert.equal(task.confidence_score, 0.0);
    assert.equal(task.risk_score, 0.5);
  });

  it('should enforce foreign key constraints', () => {
    const now = new Date().toISOString();

    assert.throws(() => {
      db.prepare(`
        INSERT INTO task_nodes (
          task_id, session_id, description, created_at, updated_at,
          execution_state, validation_state, verification_state,
          convergence_status, discovered_by
        ) VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?)
      `).run('orphan-task', 'nonexistent-session', 'Orphan', now, now,
        'DISCOVERED', 'PENDING', 'PENDING', 'OPEN', 'PLANNER');
    });
  });

  it('should enforce valid execution_state values', () => {
    const now = new Date().toISOString();

    assert.throws(() => {
      db.prepare(`
        INSERT INTO task_nodes (
          task_id, session_id, description, created_at, updated_at,
          execution_state, validation_state, verification_state,
          convergence_status, discovered_by
        ) VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?)
      `).run('bad-state-task', 'test-session-001', 'Bad state', now, now,
        'INVALID_STATE', 'PENDING', 'PENDING', 'OPEN', 'PLANNER');
    });
  });

  it('should insert evidence records', () => {
    const evidenceId = 'test-evidence-001';
    const now = new Date().toISOString();

    db.prepare(`
      INSERT INTO evidence_records (
        evidence_id, task_id, session_id, created_at,
        evidence_type, source_agent, raw_output, parsed_result,
        confidence, reproducible
      ) VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?)
    `).run(evidenceId, 'test-task-001', 'test-session-001', now,
      'SHELL_EXIT_CODE', 'EXECUTOR', 'exit 0', 'PASS', 0.95, 1);

    const evidence = db.prepare('SELECT * FROM evidence_records WHERE evidence_id = ?').get(evidenceId) as any;
    assert.ok(evidence);
    assert.equal(evidence.parsed_result, 'PASS');
    assert.equal(evidence.confidence, 0.95);
    assert.equal(evidence.fabricated, 0);
  });

  it('should insert audit log entries', () => {
    const logId = 'test-log-001';
    const now = new Date().toISOString();

    db.prepare(`
      INSERT INTO audit_log (log_id, session_id, logged_at, event_type, summary, integrity_hash)
      VALUES (?, ?, ?, ?, ?, ?)
    `).run(logId, 'test-session-001', now, 'SESSION_START', 'Session started', 'abc123def456');

    const log = db.prepare('SELECT * FROM audit_log WHERE log_id = ?').get(logId) as any;
    assert.ok(log);
    assert.equal(log.event_type, 'SESSION_START');
  });

  it('should query tasks by session', () => {
    const tasks = db.prepare(
      'SELECT * FROM task_nodes WHERE session_id = ? ORDER BY created_at'
    ).all('test-session-001') as any[];

    assert.ok(tasks.length >= 1);
    assert.equal(tasks[0].session_id, 'test-session-001');
  });
});

// ──────────────────────────────────────────
// State Transition Tests
// ──────────────────────────────────────────

describe('State Transitions', () => {
  it('should define permitted transitions for all states', () => {
    assert.ok(PERMITTED_TRANSITIONS.size > 0);
    assert.ok(PERMITTED_TRANSITIONS.has('UNDISCOVERED'));
    assert.ok(PERMITTED_TRANSITIONS.has('EXECUTING'));
    assert.ok(PERMITTED_TRANSITIONS.has('VERIFIED'));
  });

  it('should define forbidden transitions', () => {
    assert.ok(FORBIDDEN_TRANSITIONS.length > 0);
    // EXECUTING → COMPLETE is forbidden
    assert.ok(FORBIDDEN_TRANSITIONS.some(
      ([from, to]) => from === 'EXECUTING' && to === 'COMPLETE'
    ));
  });

  it('should allow VERIFIED → COMPLETE', () => {
    const allowed = PERMITTED_TRANSITIONS.get('VERIFIED');
    assert.ok(allowed);
    assert.ok(allowed.includes('COMPLETE'));
  });

  it('should not allow EXECUTING → COMPLETE', () => {
    const allowed = PERMITTED_TRANSITIONS.get('EXECUTING');
    assert.ok(allowed);
    assert.ok(!allowed.includes('COMPLETE'));
  });
});
