export interface CheckInput {
  /** What the database answers to a question that holds this word; else what a good set says. */
  readonly sql?: Readonly<Record<string, string>>;
  /** Something that is refused in a good set and goes through here. */
  readonly open?: string;
  /** A person whose own task fails here. */
  readonly shut?: string;
  /** What a refused person hears instead of the rule that refused. */
  readonly refusal?: string;
  /** The rows part answers only after psql said this word. */
  readonly rowsKnownAfter?: string;
}
