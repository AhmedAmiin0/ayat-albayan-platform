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

export interface Moved {
  old: string;
  file: string;
}

/** A file on both sides of the branch. */
export interface Compared {
  before: string;
  now: string;
  hunks: readonly Hunk[];
}

export interface Change {
  file: string;
  added: boolean;
  /** Look at all of it, not only at the changed lines: it is new, or one of its tests was cut. */
  whole: boolean;
  /** The changed lines of code of a file that was there before. */
  changed: readonly number[];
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
  /** Of the changed lines; null when there are none. */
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
