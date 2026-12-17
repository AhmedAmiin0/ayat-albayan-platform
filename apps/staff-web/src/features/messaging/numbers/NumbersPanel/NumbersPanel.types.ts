export interface NumbersPanelProps {
  /** The settings search; the panel hides when it does not match. */
  query: string;
  onSaved: (message: string) => void;
}
