"use strict";
/**
 * AUTONOMOUS MODE — Hook: Common IPC client
 *
 * Shared logic for hook scripts to communicate with the orchestrator daemon.
 * Reads from stdin, forwards to daemon via Unix socket, writes to stdout.
 */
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
exports.sendToDaemon = sendToDaemon;
exports.readStdin = readStdin;
exports.writeStdout = writeStdout;
const net = __importStar(require("net"));
const path = __importStar(require("path"));
const fs = __importStar(require("fs"));
const STATE_DIR = path.join(process.env.HOME || process.env.USERPROFILE || '~', '.gemini', 'extensions', 'autonomous-mode', 'state');
const SOCKET_PATH = path.join(STATE_DIR, 'orchestrator.sock');
/**
 * Send a request to the orchestrator daemon and return its response.
 */
function sendToDaemon(hookEvent, input) {
    return new Promise((resolve, reject) => {
        // If daemon socket doesn't exist, return empty response (no-op)
        if (!fs.existsSync(SOCKET_PATH)) {
            resolve({});
            return;
        }
        const client = net.createConnection(SOCKET_PATH, () => {
            const request = JSON.stringify({
                hookEvent,
                sessionId: input.session_id,
                cwd: input.cwd,
                timestamp: input.timestamp,
                payload: input,
            });
            client.end(request);
        });
        let data = '';
        client.on('data', (chunk) => { data += chunk.toString(); });
        client.on('end', () => {
            try {
                resolve(JSON.parse(data));
            }
            catch {
                resolve({});
            }
        });
        client.on('error', (err) => {
            // Daemon not running — return empty response
            process.stderr.write(`[AUTONOMOUS MODE] Warning: daemon not reachable (${err.message})\n`);
            resolve({});
        });
    });
}
/**
 * Read the full hook input from stdin.
 */
function readStdin() {
    return new Promise((resolve, reject) => {
        let data = '';
        process.stdin.setEncoding('utf-8');
        process.stdin.on('data', (chunk) => { data += chunk; });
        process.stdin.on('end', () => {
            try {
                resolve(JSON.parse(data));
            }
            catch (err) {
                reject(new Error(`Failed to parse stdin: ${err}`));
            }
        });
        process.stdin.on('error', reject);
    });
}
/**
 * Write the hook output to stdout (must be valid JSON, nothing else).
 */
function writeStdout(output) {
    process.stdout.write(JSON.stringify(output));
}
//# sourceMappingURL=ipc-client.js.map