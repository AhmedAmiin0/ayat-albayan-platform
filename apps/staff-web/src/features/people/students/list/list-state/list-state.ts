import { queryStateOf, t, type QueryStateKind } from '@ab/web-kit';

const EMPTY_TEXT: Readonly<Record<QueryStateKind, () => string>> = {
  loading: () => t.common.loading,
  error: () => '',
  empty: () => t.common.notFound,
  data: () => t.common.notFound,
};

interface ListQuery {
  data: unknown;
  isError: boolean;
}

/** The table's empty line says loading only while loading, never beside a failure. */
export function studentListState(list: ListQuery) {
  const kind = queryStateOf(list);
  return { failed: kind === 'error', emptyText: EMPTY_TEXT[kind]() };
}
