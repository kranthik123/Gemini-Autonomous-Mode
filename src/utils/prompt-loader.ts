/**
 * AUTONOMOUS MODE — Prompt Template Loader
 *
 * Loads machine-readable prompt templates from src/prompts/.
 * Supports variable substitution ({{variable}}) and caching.
 */

import * as fs from 'fs';
import * as path from 'path';

const PROMPTS_DIR = path.join(__dirname, '..', 'prompts');
const templateCache = new Map<string, string>();

/**
 * Load a prompt template by name (without extension).
 * Templates are cached after first load.
 *
 * @param templateName - e.g. 'planner', 'executor', 'validator'
 * @returns The raw template string
 */
export function loadPromptTemplate(templateName: string): string {
  if (templateCache.has(templateName)) {
    return templateCache.get(templateName)!;
  }

  const filePath = path.join(PROMPTS_DIR, `${templateName}.prompt.txt`);

  if (!fs.existsSync(filePath)) {
    throw new Error(`Prompt template not found: ${filePath}`);
  }

  const content = fs.readFileSync(filePath, 'utf-8');
  templateCache.set(templateName, content);
  return content;
}

/**
 * Render a prompt template with variable substitution.
 * Variables are in the format {{variableName}}.
 *
 * @param templateName - e.g. 'planner'
 * @param variables - Key-value map of variables to substitute
 * @returns The rendered prompt string
 */
export function renderPrompt(
  templateName: string,
  variables: Record<string, string>
): string {
  let template = loadPromptTemplate(templateName);

  for (const [key, value] of Object.entries(variables)) {
    const pattern = new RegExp(`\\{\\{${key}\\}\\}`, 'g');
    template = template.replace(pattern, value);
  }

  return template;
}

/**
 * List all available prompt templates.
 */
export function listPromptTemplates(): string[] {
  if (!fs.existsSync(PROMPTS_DIR)) return [];

  return fs
    .readdirSync(PROMPTS_DIR)
    .filter((f) => f.endsWith('.prompt.txt'))
    .map((f) => f.replace('.prompt.txt', ''));
}

/**
 * Clear the template cache (useful for development/testing).
 */
export function clearPromptCache(): void {
  templateCache.clear();
}
