"use strict";
Object.defineProperty(exports, "__esModule", { value: true });
/**
 * Hook: SessionEnd
 * Signals daemon to generate report and shut down.
 */
const ipc_client_1 = require("./ipc-client");
async function main() {
    const input = await (0, ipc_client_1.readStdin)();
    const response = await (0, ipc_client_1.sendToDaemon)('SessionEnd', input);
    (0, ipc_client_1.writeStdout)(response);
}
main().catch((err) => {
    process.stderr.write(`[AUTONOMOUS MODE] SessionEnd error: ${err.message}\n`);
    (0, ipc_client_1.writeStdout)({});
});
//# sourceMappingURL=session-end.js.map