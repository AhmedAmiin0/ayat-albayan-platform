import { queryStateOf, t, type QueryStateKind } from '@ab/web-kit';

/** Without an entry the list was read, and says that nobody is in it. */
const EMPTY_TEXT: Partial<Record<QueryStateKind, () => string>> = {
  loading: () => t.common.loading,
  error: () => '',
};

interface ListQuery {
  data: unknown;
  isError: boolean;
  /** The rows of the list before, while this one is read. */
  isPlaceholderData?: boolean;
}

/** The table's empty line says loading only while loading, never beside a failure. */
export function studentListState(list: ListQuery, nobody: string = t.common.notFound) {
  const kind = queryStateOf(list);
  const text = EMPTY_TEXT[list.isPlaceholderData ? 'loading' : kind]?.() ?? nobody;
  return { failed: kind === 'error', emptyText: text };
}
