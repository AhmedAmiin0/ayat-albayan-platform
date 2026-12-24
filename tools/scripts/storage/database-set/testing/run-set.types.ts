export interface SetInput {
  /** What the stand-in for docker does after it noted its call: a /bin/sh body. */
  readonly docker?: string;
  readonly env?: Readonly<Record<string, string>>;
  /** Changes the lines of a good keys file. */
  readonly keys?: (text: string) => string;
  readonly keysMode?: number;
}

export interface SetRun {
  readonly status: number | null;
  /** Everything the script wrote, as the public log of a run would show it. */
  readonly log: string;
  /** The arguments of each call of docker, in order. */
  readonly calls: readonly string[];
  readonly keys: Readonly<Record<string, string>>;
}
