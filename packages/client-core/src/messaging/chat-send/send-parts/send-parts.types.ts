export interface TextParts {
  head: string;
  /** What is left for the next part; empty when the text fits in one. */
  rest: string;
}
