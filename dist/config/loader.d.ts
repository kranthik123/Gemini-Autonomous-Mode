/**
 * AUTONOMOUS MODE — Configuration Loader
 *
 * Loads configuration from the autonomous.config.json file,
 * merging with defaults. Creates the config file on first run.
 */
import { AutonomousConfig } from './defaults';
/**
 * Ensure the extension directory structure exists.
 */
export declare function ensureDirectoryStructure(): void;
/**
 * Load configuration, merging user overrides with defaults.
 * Creates the config file with defaults if it doesn't exist.
 */
export declare function loadConfig(): AutonomousConfig;
/**
 * Write configuration to disk.
 */
export declare function writeConfig(config: AutonomousConfig): void;
/**
 * Get extension paths.
 */
export declare const PATHS: {
    readonly extensionDir: string;
    readonly configDir: string;
    readonly configFile: string;
    readonly stateDir: string;
    readonly sessionsDir: string;
    readonly archivedDir: string;
    readonly logsDir: string;
    readonly auditDir: string;
};
//# sourceMappingURL=loader.d.ts.map