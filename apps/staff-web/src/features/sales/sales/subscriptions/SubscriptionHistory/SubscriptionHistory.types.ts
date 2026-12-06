export interface SubscriptionHistoryProps {
  /** The opened subscription (one of mine; the API answers 404 otherwise). */
  id: string;
  /** The row's student, so the drawer is named before the history arrives. */
  name?: string | undefined;
  onClose: () => void;
}
