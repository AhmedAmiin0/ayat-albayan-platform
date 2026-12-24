/** Something a difference is about. Its names are shown only when the migrations hold them. */
export interface Subject {
  /** What it is, in words that hold no name: `table`, `POLICY`. */
  readonly what: string;
  readonly names: readonly string[];
  /** The table it belongs to, for what is no table itself. */
  readonly table: string | null;
  /** How it is written when every name in it is public. */
  readonly shown: string;
}
