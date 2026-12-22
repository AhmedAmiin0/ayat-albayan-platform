import type { CrmContactPage } from '@ab/shared';

/** useInfiniteQuery's options of the phone list (plain: client-core has no react-query). */
export interface CrmContactsPagerOptions {
  queryKey: readonly unknown[];
  queryFn: (ctx: { pageParam: string | undefined }) => Promise<CrmContactPage>;
  initialPageParam: string | undefined;
  getNextPageParam: (last: CrmContactPage) => string | undefined;
  staleTime: number;
}
