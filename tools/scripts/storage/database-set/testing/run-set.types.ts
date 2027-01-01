export interface SetInput {
  /** What the stand-in for docker does after it noted its call: a /bin/sh body. */
  readonly docker?: string;
  /** More stand-ins: name → /bin/sh body. They note their own calls in $TRIAL/calls. */
  readonly programs?: Readonly<Record<string, string>>;
  /** What stands in the trial's folder before the start. */
  readonly files?: Readonly<Record<string, string>>;
  /** The rights of a folder of the data that is there before the start. */
  readonly dataMode?: number;
  readonly args?: readonly string[];
  readonly env?: Readonly<Record<string, string>>;
  /** Changes the lines of a good keys file. */
  readonly keys?: (text: string) => string;
  readonly keysMode?: number;
}

export interface SetRun {
  /** The folder that SET_DATA named. */
  readonly data: string;
  /** The folder of this run: the stand-ins, their notes and the data lie in it. */
  readonly trial: string;
  readonly status: number | null;
  /** Everything the script wrote, as the public log of a run would show it. */
  readonly log: string;
  /** The arguments of each call of docker, in order. */
  readonly calls: readonly string[];
  readonly keys: Readonly<Record<string, string>>;
}
