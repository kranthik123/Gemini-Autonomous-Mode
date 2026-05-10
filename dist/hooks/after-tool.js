"use strict";
Object.defineProperty(exports, "__esModule", { value: true });
/**
 * Hook: AfterTool
 * Captures tool results as evidence records.
 */
const ipc_client_1 = require("./ipc-client");
async function main() {
    const input = await (0, ipc_client_1.readStdin)();
    const response = await (0, ipc_client_1.sendToDaemon)('AfterTool', input);
    (0, ipc_client_1.writeStdout)(response);
}
main().catch((err) => {
    process.stderr.write(`[AUTONOMOUS MODE] AfterTool error: ${err.message}\n`);
    (0, ipc_client_1.writeStdout)({});
});
//# sourceMappingURL=after-tool.js.map