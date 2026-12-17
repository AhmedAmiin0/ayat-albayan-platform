import { pagesAround } from '@ab/shared/mushaf';
import type { QueryClient } from '@tanstack/react-query';
import type { MushafFilesPort } from './mushaf-files.port';
import { mushafPageQuery } from './mushaf-page.query-options';
import { mushafKeys } from './mushaf.keys';

/**
 * Only the open page and the ones beside it stay in memory (docs/73): the rest are dropped and
 * the neighbours are fetched ahead, so a page turn draws from the cache.
 */
export function keepPagesAround(
  client: QueryClient,
  at: { files: MushafFilesPort; page: number },
): void {
  const keep = pagesAround(at.page);
  client.removeQueries({
    queryKey: mushafKeys.pages(),
    predicate: (query) => !keep.some((page) => page === query.queryKey[3]),
  });
  // A failed read ahead is retried when the page is opened.
  keep.forEach((page) => void client.query(mushafPageQuery(at.files, page)).catch(() => undefined));
}
