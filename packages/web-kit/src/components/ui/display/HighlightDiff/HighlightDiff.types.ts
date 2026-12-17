export interface HighlightDiffProps {
  /** The name to show, exactly as typed / stored. */
  text: string;
  /** The name it is compared with; letters of `text` that differ get underlined. */
  against: string;
}
