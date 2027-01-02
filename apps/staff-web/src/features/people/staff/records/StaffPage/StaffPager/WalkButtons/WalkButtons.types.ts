export interface WalkButtonsProps {
  /** The next page's cursor; null on the last page. */
  next: string | null;
  after: readonly string[];
  onWalk: (after: string[]) => void;
}
