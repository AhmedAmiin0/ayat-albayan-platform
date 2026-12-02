export interface JoinProblemProps {
  error: unknown;
  /** A refused join in the page's words; else the lesson's. */
  problem?: ((error: unknown) => string) | undefined;
}
