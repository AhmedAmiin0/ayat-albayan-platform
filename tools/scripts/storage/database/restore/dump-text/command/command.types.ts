/** What a program says, and whether the run may go on. */
export interface Answer {
  readonly lines: readonly string[];
  readonly red: boolean;
}
