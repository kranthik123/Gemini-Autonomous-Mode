/**
 * Hook: SessionStart
 * Spawns the daemon if not running, initializes session state.
 */
import { readStdin, sendToDaemon, writeStdout } from './ipc-client';
import { spawn } from 'child_process';
import * as path from 'path';
import * as fs from 'fs';

const STATE_DIR = path.join(
  process.env.HOME || process.env.USERPROFILE || '~',
  '.gemini', 'extensions', 'autonomous-mode', 'state'
);
const SOCKET_PATH = path.join(STATE_DIR, 'orchestrator.sock');
const DAEMON_SCRIPT = path.join(__dirname, '..', 'orchestrator', 'daemon.js');

async function main() {
  const input = await readStdin();

  // Spawn daemon if not running
  if (!fs.existsSync(SOCKET_PATH)) {
    const child = spawn('node', [DAEMON_SCRIPT], {
      detached: true,
      stdio: 'ignore',
      env: { ...process.env },
    });
    child.unref();
    // Wait briefly for socket to appear
    await new Promise(r => setTimeout(r, 1000));
  }

  const response = await sendToDaemon('SessionStart', input);
  writeStdout(response);
}

main().catch((err) => {
  process.stderr.write(`[AUTONOMOUS MODE] SessionStart error: ${err.message}\n`);
  writeStdout({});
});
