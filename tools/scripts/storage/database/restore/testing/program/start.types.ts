export interface StartInput {
  readonly args?: readonly string[];
  readonly env?: Readonly<Record<string, string>>;
  readonly input?: string | Buffer;
}

export interface Started {
  readonly status: number | null;
  readonly lines: readonly string[];
  /** Everything the program wrote, as the public log of a run would show it. */
  readonly log: string;
}
