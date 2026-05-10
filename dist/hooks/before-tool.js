"use strict";
Object.defineProperty(exports, "__esModule", { value: true });
/**
 * Hook: BeforeTool
 * Classifies tool calls, enforces safety guards.
 */
const ipc_client_1 = require("./ipc-client");
async function main() {
    const input = await (0, ipc_client_1.readStdin)();
    const response = await (0, ipc_client_1.sendToDaemon)('BeforeTool', input);
    (0, ipc_client_1.writeStdout)(response);
}
main().catch((err) => {
    process.stderr.write(`[AUTONOMOUS MODE] BeforeTool error: ${err.message}\n`);
    (0, ipc_client_1.writeStdout)({ decision: 'allow' });
});
//# sourceMappingURL=before-tool.js.map