import type { ActionRow } from '@/inbox/leads/crm/contacts/parts/ActionRows/ActionRows.types';

/** A catalogue read: on its way, failed with nothing to show, empty, or rows. */
export type CatalogState = 'loading' | 'failed' | 'empty' | 'ready';

export interface CatalogListProps {
  state: CatalogState;
  rows: readonly ActionRow[];
  /** What an empty catalogue says. */
  empty: string;
  /** What a failed read says, over its retry. */
  failed: string;
  onRetry: () => void;
  /** A row action's refusal (archive, restore). */
  error: string | null;
}
