"use strict";
/**
 * AUTONOMOUS MODE — Configuration Loader
 *
 * Loads configuration from the autonomous.config.json file,
 * merging with defaults. Creates the config file on first run.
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
exports.PATHS = void 0;
exports.ensureDirectoryStructure = ensureDirectoryStructure;
exports.loadConfig = loadConfig;
exports.writeConfig = writeConfig;
const fs = __importStar(require("fs"));
const path = __importStar(require("path"));
const os = __importStar(require("os"));
const defaults_1 = require("./defaults");
const EXTENSION_DIR = path.join(os.homedir(), '.gemini', 'extensions', 'autonomous-mode');
const CONFIG_DIR = path.join(EXTENSION_DIR, 'config');
const CONFIG_FILE = path.join(CONFIG_DIR, 'autonomous.config.json');
/**
 * Deep merge two objects. Source values override target values.
 * Arrays are replaced, not merged.
 */
function deepMerge(target, source) {
    const result = { ...target };
    for (const key of Object.keys(source)) {
        const sourceVal = source[key];
        const targetVal = target[key];
        if (sourceVal !== undefined &&
            sourceVal !== null &&
            typeof sourceVal === 'object' &&
            !Array.isArray(sourceVal) &&
            typeof targetVal === 'object' &&
            !Array.isArray(targetVal) &&
            targetVal !== null) {
            result[key] = deepMerge(targetVal, sourceVal);
        }
        else if (sourceVal !== undefined) {
            result[key] = sourceVal;
        }
    }
    return result;
}
/**
 * Ensure the extension directory structure exists.
 */
function ensureDirectoryStructure() {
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
function loadConfig() {
    ensureDirectoryStructure();
    if (!fs.existsSync(CONFIG_FILE)) {
        writeConfig(defaults_1.DEFAULT_CONFIG);
        return { ...defaults_1.DEFAULT_CONFIG };
    }
    try {
        const raw = fs.readFileSync(CONFIG_FILE, 'utf-8');
        const userConfig = JSON.parse(raw);
        return deepMerge(defaults_1.DEFAULT_CONFIG, userConfig);
    }
    catch (err) {
        console.error(`[AUTONOMOUS MODE] Warning: Failed to parse config at ${CONFIG_FILE}. Using defaults.`, err);
        return { ...defaults_1.DEFAULT_CONFIG };
    }
}
/**
 * Write configuration to disk.
 */
function writeConfig(config) {
    ensureDirectoryStructure();
    fs.writeFileSync(CONFIG_FILE, JSON.stringify(config, null, 2), 'utf-8');
}
/**
 * Get extension paths.
 */
exports.PATHS = {
    extensionDir: EXTENSION_DIR,
    configDir: CONFIG_DIR,
    configFile: CONFIG_FILE,
    stateDir: path.join(EXTENSION_DIR, 'state'),
    sessionsDir: path.join(EXTENSION_DIR, 'state', 'sessions'),
    archivedDir: path.join(EXTENSION_DIR, 'state', 'sessions', 'archived'),
    logsDir: path.join(EXTENSION_DIR, 'logs'),
    auditDir: path.join(EXTENSION_DIR, 'logs', 'audit'),
};
//# sourceMappingURL=loader.js.map