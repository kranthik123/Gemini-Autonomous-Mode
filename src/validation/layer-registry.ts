/**
 * AUTONOMOUS MODE — Validation Layer Registry
 *
 * All 20 validation layers as defined in the spec.
 * Each layer: number, name, classification, applicable types, method.
 */

export type LayerClassification = 'REQUIRED' | 'OPTIONAL';

export interface ValidationLayer {
  layer: number;
  name: string;
  classification: LayerClassification;
  description: string;
  method: string;
  applicableWhen: string;
  passDefinition: string;
  failDefinition: string;
}

export const VALIDATION_LAYERS: ReadonlyArray<ValidationLayer> = [
  { layer: 1, name: 'Syntax Validation', classification: 'REQUIRED', description: 'Code parses without syntax errors', method: 'Language-specific parser or linter', applicableWhen: 'Any code file modified', passDefinition: 'Zero syntax errors', failDefinition: 'Any syntax error' },
  { layer: 2, name: 'Type Checking', classification: 'REQUIRED', description: 'Type system passes without errors', method: 'tsc --noEmit, mypy, etc.', applicableWhen: 'Typed language code modified', passDefinition: 'Zero type errors', failDefinition: 'Any type error' },
  { layer: 3, name: 'Lint Compliance', classification: 'REQUIRED', description: 'Linter passes with project rules', method: 'eslint, pylint, etc.', applicableWhen: 'Any code file modified', passDefinition: 'Zero lint errors (warnings OK)', failDefinition: 'Any lint error' },
  { layer: 4, name: 'Build Success', classification: 'REQUIRED', description: 'Project builds successfully', method: 'npm run build, make, etc.', applicableWhen: 'Any source file modified', passDefinition: 'Exit code 0', failDefinition: 'Non-zero exit code' },
  { layer: 5, name: 'Unit Tests', classification: 'OPTIONAL', description: 'Unit test suite passes', method: 'Test runner (jest, pytest, etc.)', applicableWhen: 'Test files exist', passDefinition: 'All tests pass', failDefinition: 'Any test failure' },
  { layer: 6, name: 'Integration Tests', classification: 'OPTIONAL', description: 'Integration test suite passes', method: 'Test runner with integration config', applicableWhen: 'Integration tests exist', passDefinition: 'All tests pass', failDefinition: 'Any test failure' },
  { layer: 7, name: 'File Existence', classification: 'REQUIRED', description: 'All expected files exist on disk', method: 'File system check', applicableWhen: 'Always', passDefinition: 'All target files exist', failDefinition: 'Any missing file' },
  { layer: 8, name: 'Content Verification', classification: 'REQUIRED', description: 'File contents match expectations', method: 'Read file and verify', applicableWhen: 'Files were modified', passDefinition: 'Content matches intent', failDefinition: 'Content does not match' },
  { layer: 9, name: 'Dependency Resolution', classification: 'OPTIONAL', description: 'All imports and dependencies resolve', method: 'Dependency check command', applicableWhen: 'Dependencies modified', passDefinition: 'All dependencies resolve', failDefinition: 'Unresolved dependency' },
  { layer: 10, name: 'Regression Check', classification: 'REQUIRED', description: 'No regressions in existing functionality', method: 'Run full test suite', applicableWhen: 'Any code modified', passDefinition: 'No new failures', failDefinition: 'New test failure' },
  { layer: 11, name: 'Requirement Coverage', classification: 'REQUIRED', description: 'All stated requirements are addressed', method: 'Cross-reference requirements with evidence', applicableWhen: 'Always', passDefinition: 'All requirements have evidence', failDefinition: 'Uncovered requirement' },
  { layer: 12, name: 'Edge Case Coverage', classification: 'OPTIONAL', description: 'Edge cases are handled', method: 'Manual or automated edge case testing', applicableWhen: 'Code with complex logic', passDefinition: 'Edge cases documented or tested', failDefinition: 'Unhandled edge case' },
  { layer: 13, name: 'Error Handling', classification: 'OPTIONAL', description: 'Errors are properly handled', method: 'Code review and testing', applicableWhen: 'Code with I/O or external calls', passDefinition: 'Errors caught and handled', failDefinition: 'Unhandled error path' },
  { layer: 14, name: 'Security Check', classification: 'OPTIONAL', description: 'No security vulnerabilities introduced', method: 'Static analysis, dependency audit', applicableWhen: 'Code handling input, auth, or data', passDefinition: 'No vulnerabilities found', failDefinition: 'Vulnerability detected' },
  { layer: 15, name: 'Performance Check', classification: 'OPTIONAL', description: 'No performance regressions', method: 'Benchmarks or profiling', applicableWhen: 'Performance-critical code', passDefinition: 'Within acceptable bounds', failDefinition: 'Performance regression' },
  { layer: 16, name: 'Documentation', classification: 'OPTIONAL', description: 'Code and API documentation updated', method: 'Check for comments, README, docs', applicableWhen: 'Public API modified', passDefinition: 'Documentation exists', failDefinition: 'Missing documentation' },
  { layer: 17, name: 'Code Style', classification: 'OPTIONAL', description: 'Follows project code style conventions', method: 'Formatter check (prettier, black, etc.)', applicableWhen: 'Any code modified', passDefinition: 'Formatted correctly', failDefinition: 'Style violations' },
  { layer: 18, name: 'API Compatibility', classification: 'OPTIONAL', description: 'No breaking API changes (or documented)', method: 'API diff check', applicableWhen: 'Public API modified', passDefinition: 'Backward compatible or documented', failDefinition: 'Undocumented breaking change' },
  { layer: 19, name: 'Configuration Validation', classification: 'OPTIONAL', description: 'Config files are valid', method: 'Schema validation', applicableWhen: 'Config files modified', passDefinition: 'Config parses and validates', failDefinition: 'Invalid config' },
  { layer: 20, name: 'Acceptance Criteria', classification: 'REQUIRED', description: 'All acceptance criteria are met', method: 'Cross-reference criteria with evidence', applicableWhen: 'Always', passDefinition: 'All criteria met with evidence', failDefinition: 'Unmet criterion' },
];

/**
 * Get a validation layer by number.
 */
export function getLayer(layerNum: number): ValidationLayer | undefined {
  return VALIDATION_LAYERS.find(l => l.layer === layerNum);
}

/**
 * Get all required layers.
 */
export function getRequiredLayers(): ValidationLayer[] {
  return VALIDATION_LAYERS.filter(l => l.classification === 'REQUIRED');
}

/**
 * Get all optional layers.
 */
export function getOptionalLayers(): ValidationLayer[] {
  return VALIDATION_LAYERS.filter(l => l.classification === 'OPTIONAL');
}
