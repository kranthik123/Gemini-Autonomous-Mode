"use strict";
Object.defineProperty(exports, "__esModule", { value: true });
/**
 * Hook: BeforeAgent
 * Injects orchestration context via systemMessage.
 */
const ipc_client_1 = require("./ipc-client");
async function main() {
    const input = await (0, ipc_client_1.readStdin)();
    const response = await (0, ipc_client_1.sendToDaemon)('BeforeAgent', input);
    (0, ipc_client_1.writeStdout)(response);
}
main().catch((err) => {
    process.stderr.write(`[AUTONOMOUS MODE] BeforeAgent error: ${err.message}\n`);
    (0, ipc_client_1.writeStdout)({});
});
//# sourceMappingURL=before-agent.js.map