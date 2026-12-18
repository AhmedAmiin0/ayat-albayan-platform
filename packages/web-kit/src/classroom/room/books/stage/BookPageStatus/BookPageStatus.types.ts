export interface BookPageStatusProps {
  failed: boolean;
  /** Read the page again; null when there is nothing to retry (the room cannot read pages). */
  onRetry: (() => void) | null;
}
