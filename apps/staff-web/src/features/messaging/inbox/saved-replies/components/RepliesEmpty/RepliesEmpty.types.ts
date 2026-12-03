import type { RepliesPicker } from '@/features/messaging/inbox/saved-replies/hooks/use-replies-picker';

export interface RepliesEmptyProps {
  picker: RepliesPicker;
}

/** What the empty list's wording depends on. */
export type EmptyState = Pick<RepliesPicker, 'failed' | 'loading' | 'query' | 'tab' | 'bySlash'>;
