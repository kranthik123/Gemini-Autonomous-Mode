/**
 * Hook: BeforeTool
 * Classifies tool calls, enforces safety guards.
 */
import { readStdin, sendToDaemon, writeStdout } from './ipc-client';

async function main() {
  const input = await readStdin();
  const response = await sendToDaemon('BeforeTool', input);
  writeStdout(response);
}

main().catch((err) => {
  process.stderr.write(`[AUTONOMOUS MODE] BeforeTool error: ${err.message}\n`);
  writeStdout({ decision: 'allow' });
});
