/**
 * AUTONOMOUS MODE — Hook: Common IPC client
 *
 * Shared logic for hook scripts to communicate with the orchestrator daemon.
 * Reads from stdin, forwards to daemon via Unix socket, writes to stdout.
 */
export interface HookInput {
    session_id: string;
    transcript_path: string;
    cwd: string;
    hook_event_name: string;
    timestamp: string;
    [key: string]: unknown;
}
/**
 * Send a request to the orchestrator daemon and return its response.
 */
export declare function sendToDaemon(hookEvent: string, input: HookInput): Promise<Record<string, unknown>>;
/**
 * Read the full hook input from stdin.
 */
export declare function readStdin(): Promise<HookInput>;
/**
 * Write the hook output to stdout (must be valid JSON, nothing else).
 */
export declare function writeStdout(output: Record<string, unknown>): void;
//# sourceMappingURL=ipc-client.d.ts.map