/**
 * Hook: AfterAgent
 * Parses response, drives the autonomous loop via continue flag.
 */
import { readStdin, sendToDaemon, writeStdout } from './ipc-client';

async function main() {
  const input = await readStdin();
  const response = await sendToDaemon('AfterAgent', input);
  writeStdout(response);
}

main().catch((err) => {
  process.stderr.write(`[AUTONOMOUS MODE] AfterAgent error: ${err.message}\n`);
  writeStdout({});
});
