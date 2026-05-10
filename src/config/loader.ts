/**
 * AUTONOMOUS MODE — Configuration Loader
 *
 * Loads configuration from the autonomous.config.json file,
 * merging with defaults. Creates the config file on first run.
 */

import * as fs from 'fs';
import * as path from 'path';
import * as os from 'os';
import { AutonomousConfig, DEFAULT_CONFIG } from './defaults';

const EXTENSION_DIR = path.join(os.homedir(), '.gemini', 'extensions', 'autonomous-mode');
const CONFIG_DIR = path.join(EXTENSION_DIR, 'config');
const CONFIG_FILE = path.join(CONFIG_DIR, 'autonomous.config.json');

/**
 * Deep merge two objects. Source values override target values.
 * Arrays are replaced, not merged.
 */
function deepMerge<T extends Record<string, any>>(target: T, source: Partial<T>): T {
  const result = { ...target };
  for (const key of Object.keys(source) as Array<keyof T>) {
    const sourceVal = source[key];
    const targetVal = target[key];

    if (
      sourceVal !== undefined &&
      sourceVal !== null &&
      typeof sourceVal === 'object' &&
      !Array.isArray(sourceVal) &&
      typeof targetVal === 'object' &&
      !Array.isArray(targetVal) &&
      targetVal !== null
    ) {
      result[key] = deepMerge(targetVal as any, sourceVal as any);
    } else if (sourceVal !== undefined) {
      result[key] = sourceVal as T[keyof T];
    }
  }
  return result;
}

/**
 * Ensure the extension directory structure exists.
 */
export function ensureDirectoryStructure(): void {
  const dirs = [
    EXTENSION_DIR,
    CONFIG_DIR,
    path.join(EXTENSION_DIR, 'state', 'sessions'),
    path.join(EXTENSION_DIR, 'state', 'sessions', 'archived'),
    path.join(EXTENSION_DIR, 'logs', 'audit'),
  ];

  for (const dir of dirs) {
    fs.mkdirSync(dir, { recursive: true });
  }
}

/**
 * Load configuration, merging user overrides with defaults.
 * Creates the config file with defaults if it doesn't exist.
 */
export function loadConfig(): AutonomousConfig {
  ensureDirectoryStructure();

  if (!fs.existsSync(CONFIG_FILE)) {
    writeConfig(DEFAULT_CONFIG);
    return { ...DEFAULT_CONFIG };
  }

  try {
    const raw = fs.readFileSync(CONFIG_FILE, 'utf-8');
    const userConfig = JSON.parse(raw) as Partial<AutonomousConfig>;
    return deepMerge(DEFAULT_CONFIG, userConfig);
  } catch (err) {
    console.error(
      `[AUTONOMOUS MODE] Warning: Failed to parse config at ${CONFIG_FILE}. Using defaults.`,
      err
    );
    return { ...DEFAULT_CONFIG };
  }
}

/**
 * Write configuration to disk.
 */
export function writeConfig(config: AutonomousConfig): void {
  ensureDirectoryStructure();
  fs.writeFileSync(CONFIG_FILE, JSON.stringify(config, null, 2), 'utf-8');
}

/**
 * Get extension paths.
 */
export const PATHS = {
  extensionDir: EXTENSION_DIR,
  configDir: CONFIG_DIR,
  configFile: CONFIG_FILE,
  stateDir: path.join(EXTENSION_DIR, 'state'),
  sessionsDir: path.join(EXTENSION_DIR, 'state', 'sessions'),
  archivedDir: path.join(EXTENSION_DIR, 'state', 'sessions', 'archived'),
  logsDir: path.join(EXTENSION_DIR, 'logs'),
  auditDir: path.join(EXTENSION_DIR, 'logs', 'audit'),
} as const;
