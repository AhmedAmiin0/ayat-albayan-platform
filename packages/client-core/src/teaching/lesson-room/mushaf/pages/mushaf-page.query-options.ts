import { mushafPage, mushafPagePath } from '@ab/shared/mushaf';
import { queryOptions } from '@tanstack/react-query';
import type { MushafFilesPort } from './mushaf-files.port';
import type { MushafPageQuery } from './mushaf-pages.types';
import { mushafKeys } from './mushaf.keys';

/** A page nobody shows leaves the cache soon; the open page and its neighbours are kept. */
export const MUSHAF_PAGE_GC_MS = 15_000;

/** One page's text: the files are immutable (hashed path), so it never goes stale. */
export function mushafPageQuery(files: MushafFilesPort, page: number): MushafPageQuery {
  return queryOptions({
    queryKey: mushafKeys.page(page),
    queryFn: async ({ signal }) => mushafPage.parse(await files.json(mushafPagePath(page), signal)),
    staleTime: Infinity,
    gcTime: MUSHAF_PAGE_GC_MS,
    // Only the open page and its neighbours are kept, in memory: never in a phone's disk cache.
    meta: { noPersist: true },
  });
}
