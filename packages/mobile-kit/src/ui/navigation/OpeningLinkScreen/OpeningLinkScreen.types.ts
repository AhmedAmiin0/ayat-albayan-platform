export interface OpeningLinkScreenProps {
  /** What is opening, in one sentence. */
  text: string;
  /** Leaves the link; on a slow connection the wait can last long. */
  onHome: () => void;
}
