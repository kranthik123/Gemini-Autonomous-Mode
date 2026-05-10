/**
 * Hook: BeforeAgent
 * Injects orchestration context via systemMessage.
 */
import { readStdin, sendToDaemon, writeStdout } from './ipc-client';

async function main() {
  const input = await readStdin();
  const response = await sendToDaemon('BeforeAgent', input);
  writeStdout(response);
}

main().catch((err) => {
  process.stderr.write(`[AUTONOMOUS MODE] BeforeAgent error: ${err.message}\n`);
  writeStdout({});
});
