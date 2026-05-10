"use strict";
var __createBinding = (this && this.__createBinding) || (Object.create ? (function(o, m, k, k2) {
    if (k2 === undefined) k2 = k;
    var desc = Object.getOwnPropertyDescriptor(m, k);
    if (!desc || ("get" in desc ? !m.__esModule : desc.writable || desc.configurable)) {
      desc = { enumerable: true, get: function() { return m[k]; } };
    }
    Object.defineProperty(o, k2, desc);
}) : (function(o, m, k, k2) {
    if (k2 === undefined) k2 = k;
    o[k2] = m[k];
}));
var __setModuleDefault = (this && this.__setModuleDefault) || (Object.create ? (function(o, v) {
    Object.defineProperty(o, "default", { enumerable: true, value: v });
}) : function(o, v) {
    o["default"] = v;
});
var __importStar = (this && this.__importStar) || (function () {
    var ownKeys = function(o) {
        ownKeys = Object.getOwnPropertyNames || function (o) {
            var ar = [];
            for (var k in o) if (Object.prototype.hasOwnProperty.call(o, k)) ar[ar.length] = k;
            return ar;
        };
        return ownKeys(o);
    };
    return function (mod) {
        if (mod && mod.__esModule) return mod;
        var result = {};
        if (mod != null) for (var k = ownKeys(mod), i = 0; i < k.length; i++) if (k[i] !== "default") __createBinding(result, mod, k[i]);
        __setModuleDefault(result, mod);
        return result;
    };
})();
Object.defineProperty(exports, "__esModule", { value: true });
/**
 * Hook: SessionStart
 * Spawns the daemon if not running, initializes session state.
 */
const ipc_client_1 = require("./ipc-client");
const child_process_1 = require("child_process");
const path = __importStar(require("path"));
const fs = __importStar(require("fs"));
const STATE_DIR = path.join(process.env.HOME || process.env.USERPROFILE || '~', '.gemini', 'extensions', 'autonomous-mode', 'state');
const SOCKET_PATH = path.join(STATE_DIR, 'orchestrator.sock');
const DAEMON_SCRIPT = path.join(__dirname, '..', 'orchestrator', 'daemon.js');
async function main() {
    const input = await (0, ipc_client_1.readStdin)();
    // Spawn daemon if not running
    if (!fs.existsSync(SOCKET_PATH)) {
        const child = (0, child_process_1.spawn)('node', [DAEMON_SCRIPT], {
            detached: true,
            stdio: 'ignore',
            env: { ...process.env },
        });
        child.unref();
        // Wait briefly for socket to appear
        await new Promise(r => setTimeout(r, 1000));
    }
    const response = await (0, ipc_client_1.sendToDaemon)('SessionStart', input);
    (0, ipc_client_1.writeStdout)(response);
}
main().catch((err) => {
    process.stderr.write(`[AUTONOMOUS MODE] SessionStart error: ${err.message}\n`);
    (0, ipc_client_1.writeStdout)({});
});
//# sourceMappingURL=session-start.js.map