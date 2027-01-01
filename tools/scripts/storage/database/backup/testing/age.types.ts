export interface AgeKey {
  /** The private half, in a file of its own outside the script's folder. */
  readonly file: string;
  /** The public half. */
  readonly recipient: string;
}
