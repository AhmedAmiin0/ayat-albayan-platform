import { queryStateOf, t, type QueryStateKind } from '@ab/web-kit';

const EMPTY_TEXT: Readonly<Record<QueryStateKind, (nobody: string) => string>> = {
  loading: () => t.common.loading,
  error: () => '',
  empty: (nobody) => nobody,
  data: (nobody) => nobody,
};

interface ListQuery {
  data: unknown;
  isError: boolean;
}

/** The table's empty line says loading only while loading, never beside a failure. */
export function studentListState(list: ListQuery, nobody: string = t.common.notFound) {
  const kind = queryStateOf(list);
  return { failed: kind === 'error', emptyText: EMPTY_TEXT[kind](nobody) };
}
