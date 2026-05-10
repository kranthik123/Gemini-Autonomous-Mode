/**
 * Hook: SessionEnd
 * Signals daemon to generate report and shut down.
 */
import { readStdin, sendToDaemon, writeStdout } from './ipc-client';

async function main() {
  const input = await readStdin();
  const response = await sendToDaemon('SessionEnd', input);
  writeStdout(response);
}

main().catch((err) => {
  process.stderr.write(`[AUTONOMOUS MODE] SessionEnd error: ${err.message}\n`);
  writeStdout({});
});
