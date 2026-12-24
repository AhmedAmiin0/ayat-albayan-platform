export type Outcome = 'success' | 'failure' | 'skipped';

export interface Night {
  /** The outputs of the jobs before this one: `plan.action` → value. */
  readonly needs?: Readonly<Record<string, string>>;
  /** What the steps tell the later ones, by step id: `switch.minio` → value. */
  readonly tells?: Readonly<Record<string, string>>;
  /** Names of the steps that fail when they run. */
  readonly breaks?: readonly string[];
}

export interface NightResult {
  readonly outcomes: Readonly<Record<string, Outcome>>;
  readonly red: boolean;
  readonly outputs: Readonly<Record<string, string>>;
}
