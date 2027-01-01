export interface RestoreInput {
  readonly env?: Readonly<Record<string, string>>;
  readonly args?: readonly string[];
  /** Name of an outside program → the /bin/sh body that stands in for it; $TRIAL is the folder. */
  readonly programs?: Readonly<Record<string, string>>;
  /** What stands in the trial's folder before the start: work/…, copy/…, migrations/… */
  readonly files?: Readonly<Record<string, string>>;
  /** false: the folder work does not carry the sign of a restore that has begun. */
  readonly sign?: boolean;
  /** KEY as a path from the trial's folder. */
  readonly keyIn?: string;
}

export interface RestoreRun {
  readonly status: number | null;
  /** Everything the script wrote, as the public log of a run would show it. */
  readonly log: string;
  /** One line per started stand-in: its name and its arguments. */
  readonly calls: readonly string[];
  /** The step outputs. */
  readonly outputs: readonly string[];
  readonly folder: string;
  /** A file of the folder after the run, or undefined when there is none. */
  readonly file: (path: string) => string | undefined;
}
