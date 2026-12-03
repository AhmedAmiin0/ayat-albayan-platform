/** What a load-state view reads of a useQuery or useInfiniteQuery result. */
export interface QueryRead<T> {
  data: T | undefined;
  isError: boolean;
  refetch: () => unknown;
}

/** Which view a list shows: its skeleton, its error, its empty note or its rows. */
export type ListState = 'loading' | 'error' | 'empty' | 'list';
