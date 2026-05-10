"use strict";
Object.defineProperty(exports, "__esModule", { value: true });
/**
 * Hook: AfterAgent
 * Parses response, drives the autonomous loop via continue flag.
 */
const ipc_client_1 = require("./ipc-client");
async function main() {
    const input = await (0, ipc_client_1.readStdin)();
    const response = await (0, ipc_client_1.sendToDaemon)('AfterAgent', input);
    (0, ipc_client_1.writeStdout)(response);
}
main().catch((err) => {
    process.stderr.write(`[AUTONOMOUS MODE] AfterAgent error: ${err.message}\n`);
    (0, ipc_client_1.writeStdout)({});
});
//# sourceMappingURL=after-agent.js.map