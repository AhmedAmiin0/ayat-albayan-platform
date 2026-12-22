import { lastWriteError } from '@/inbox/leads/crm/contacts/contact-errors';
import type { ActionRow } from '@/inbox/leads/crm/contacts/parts/ActionRows/ActionRows.types';
import type { CatalogListProps, CatalogState } from './CatalogList.types';

interface Read {
  isError: boolean;
  data: { items: readonly unknown[] } | undefined;
}

/** Rows already read stay shown through a failed refresh; only no rows at all is «failed». */
export function catalogState(read: Read): CatalogState {
  const n = read.data?.items.length;
  if (n === undefined) return read.isError ? 'failed' : 'loading';
  return n === 0 ? 'empty' : 'ready';
}

interface ListAsk {
  read: Read & { refetch: () => Promise<unknown> };
  rows: readonly ActionRow[];
  words: { empty: string; failed: string };
  /** The archive write: its refusal shows over the rows. */
  archive: Parameters<typeof lastWriteError>[0][number];
}

/** The list's props from its read, its rows and its archive write. */
export const catalogList = ({ read, rows, words, archive }: ListAsk): CatalogListProps => ({
  state: catalogState(read),
  rows,
  ...words,
  onRetry: () => void read.refetch(),
  error: lastWriteError([archive]),
});
