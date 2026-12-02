/** What a load-state view reads of a useQuery or useInfiniteQuery result. */
export interface QueryRead<T> {
  data: T | undefined;
  isError: boolean;
  refetch: () => unknown;
}
