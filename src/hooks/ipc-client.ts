/**
 * AUTONOMOUS MODE — Hook: Common IPC client
 *
 * Shared logic for hook scripts to communicate with the orchestrator daemon.
 * Reads from stdin, forwards to daemon via Unix socket, writes to stdout.
 */

import * as net from 'net';
import * as path from 'path';
import * as fs from 'fs';

const STATE_DIR = path.join(
  process.env.HOME || process.env.USERPROFILE || '~',
  '.gemini', 'extensions', 'autonomous-mode', 'state'
);
const SOCKET_PATH = path.join(STATE_DIR, 'orchestrator.sock');

export interface HookInput {
  session_id: string;
  transcript_path: string;
  cwd: string;
  hook_event_name: string;
  timestamp: string;
  [key: string]: unknown;
}

/**
 * Send a request to the orchestrator daemon and return its response.
 */
export function sendToDaemon(hookEvent: string, input: HookInput): Promise<Record<string, unknown>> {
  return new Promise((resolve, reject) => {
    // If daemon socket doesn't exist, return empty response (no-op)
    if (!fs.existsSync(SOCKET_PATH)) {
      resolve({});
      return;
    }

    const client = net.createConnection(SOCKET_PATH, () => {
      const request = JSON.stringify({
        hookEvent,
        sessionId: input.session_id,
        cwd: input.cwd,
        timestamp: input.timestamp,
        payload: input,
      });
      client.end(request);
    });

    let data = '';
    client.on('data', (chunk) => { data += chunk.toString(); });
    client.on('end', () => {
      try {
        resolve(JSON.parse(data));
      } catch {
        resolve({});
      }
    });
    client.on('error', (err) => {
      // Daemon not running — return empty response
      process.stderr.write(`[AUTONOMOUS MODE] Warning: daemon not reachable (${err.message})\n`);
      resolve({});
    });
  });
}

/**
 * Read the full hook input from stdin.
 */
export function readStdin(): Promise<HookInput> {
  return new Promise((resolve, reject) => {
    let data = '';
    process.stdin.setEncoding('utf-8');
    process.stdin.on('data', (chunk) => { data += chunk; });
    process.stdin.on('end', () => {
      try {
        resolve(JSON.parse(data));
      } catch (err) {
        reject(new Error(`Failed to parse stdin: ${err}`));
      }
    });
    process.stdin.on('error', reject);
  });
}

/**
 * Write the hook output to stdout (must be valid JSON, nothing else).
 */
export function writeStdout(output: Record<string, unknown>): void {
  process.stdout.write(JSON.stringify(output));
}
