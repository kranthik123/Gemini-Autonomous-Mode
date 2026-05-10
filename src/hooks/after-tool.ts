/**
 * Hook: AfterTool
 * Captures tool results as evidence records.
 */
import { readStdin, sendToDaemon, writeStdout } from './ipc-client';

async function main() {
  const input = await readStdin();
  const response = await sendToDaemon('AfterTool', input);
  writeStdout(response);
}

main().catch((err) => {
  process.stderr.write(`[AUTONOMOUS MODE] AfterTool error: ${err.message}\n`);
  writeStdout({});
});
