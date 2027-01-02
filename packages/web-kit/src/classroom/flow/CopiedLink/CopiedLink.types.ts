export interface CopiedLinkProps {
  /** What became of the copy; empty before the press. */
  note: string;
  /** The link itself, where the page could not copy it. */
  byHand: string | null;
}
