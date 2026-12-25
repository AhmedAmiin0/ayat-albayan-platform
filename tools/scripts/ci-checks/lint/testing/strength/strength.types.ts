export interface Change {
  file: string;
  added: boolean;
}

export interface WorkspaceFiles {
  workspace: string;
  files: string[];
}

export interface Covered extends Change {
  lines: number;
  branches: number;
}

export type Verdict = 'ok' | 'weak' | 'fail';

export type Runner = 'vitest' | 'jest';

export interface CoverageRun {
  files: readonly string[];
  tests: readonly string[];
  /** The folder for the summary. */
  out: string;
}
