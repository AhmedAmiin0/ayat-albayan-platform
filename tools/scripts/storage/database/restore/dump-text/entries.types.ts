/** What pg_dump says about an object in the comment lines above it. */
export interface EntryHead {
  /** `lessons`, `lessons read_own`, `f(uuid)`; for rights with the kind: `TABLE lessons`. */
  readonly name: string;
  readonly type: string;
  /** `-` for what stands in no schema, as a schema itself. */
  readonly schema: string;
  readonly owner: string;
}

/** One object of a schema-only dump. */
export interface DumpEntry extends EntryHead {
  readonly body: string;
}

/** Comment lines that part the text. Without a head: the first or the last lines of the dump. */
export interface Frame {
  readonly at: number;
  readonly end: number;
  readonly head: EntryHead | null;
}
