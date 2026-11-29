export interface SavedRepliesStatusProps {
  pending: boolean;
  failed: boolean;
  /** Loaded with no shared reply. */
  empty: boolean;
  onRetry: () => void;
}
