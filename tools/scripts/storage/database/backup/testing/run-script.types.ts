export interface ScriptInput {
  readonly env?: Readonly<Record<string, string>>;
  readonly args?: readonly string[];
  /** Name of an outside program → the /bin/sh body that stands in for it. */
  readonly programs?: Readonly<Record<string, string>>;
  /** Files the script finds in its working folder: path → content. */
  readonly files?: Readonly<Record<string, string>>;
}

export interface ScriptRun {
  readonly status: number | null;
  /** Everything the script wrote, as the public log of a run would show it. */
  readonly log: string;
  /** The step outputs, last value of each key. */
  readonly outputs: Readonly<Record<string, string>>;
  /** One line per started stand-in: its name and its arguments. */
  readonly calls: readonly string[];
  /** What the script left in its working folder: path → content. */
  readonly files: Readonly<Record<string, string>>;
  /** The same files, those that another account of the machine may read. */
  readonly open: readonly string[];
  /** What the script left in RUNNER_TEMP: path → content. */
  readonly temp: Readonly<Record<string, string>>;
  /** The working folder itself, for a real program that opens a made file. */
  readonly folder: string;
}
