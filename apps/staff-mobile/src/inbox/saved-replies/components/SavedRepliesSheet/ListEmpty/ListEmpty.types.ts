export interface ListEmptyProps {
  failed: boolean;
  pending: boolean;
  /** Why the list is empty: no replies yet, or none match the search. */
  line: string;
  onRetry: () => void;
}
