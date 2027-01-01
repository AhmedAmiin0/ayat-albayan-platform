export type Value = string | boolean;

/** What an expression can see. A path that is not there reads as empty, as at GitHub. */
export interface Scope {
  paths: Record<string, Value>;
  /** A step before this one failed (or, for a job, a job it needs). */
  failed: boolean;
  cancelled: boolean;
}

export interface Token {
  kind: 'text' | 'sign' | 'word';
  text: string;
}
