/** A file in the diff: its name before (null: new) and now (null: deleted). */
export interface Entry {
  old: string | null;
  file: string | null;
}

export interface Hunk {
  removed: readonly number[];
  added: readonly number[];
  /** The new file's line at which it starts; lines only taken out were below it. */
  at: number;
}

export interface Change {
  file: string;
  added: boolean;
  /** The changed lines of code; null: the whole file counts. */
  changed: readonly number[] | null;
}

export interface WorkspaceChanges {
  workspace: string;
  /** Named from the workspace's folder. */
  changes: Change[];
}

/** Shares in percent. */
export interface Covered extends Change {
  lines: number;
  branches: number;
  /** Of the changed lines; null when the whole file counts. */
  touched: number | null;
}

export type Verdict = 'ok' | 'weak' | 'fail';

export type Runner = 'vitest' | 'jest';

export interface CoverageRun {
  files: readonly string[];
  tests: readonly string[];
  /** The folder for the result. */
  out: string;
}

export interface Picked {
  now: Change[];
  /** Too much for a pull request: the night measures them. */
  later: Change[];
}

export interface FileScore {
  file: string;
  score: number;
}
