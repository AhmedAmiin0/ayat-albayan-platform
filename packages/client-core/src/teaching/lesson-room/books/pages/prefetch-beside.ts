import type { QueryClient } from '@tanstack/react-query';
import type { Call } from '../../../../core/http';
import { bookPageQuery } from './books.query-options';
import type { BookPageAt } from './books-pages.types';

/** The pages beside `page` inside a book of `count` pages. */
export const pagesBeside = (page: number, count: number): number[] =>
  [page - 1, page + 1].filter((p) => p >= 1 && p <= count);

/**
 * Fetches the pages beside the one on screen ahead (docs/74: page turn p95 ≤ 400 ms with ± 1
 * page prefetched); a failed read ahead is retried when the page opens.
 */
export function prefetchBeside(
  client: QueryClient,
  at: { call: Call; page: BookPageAt; count: number },
): void {
  pagesBeside(at.page.page, at.count).forEach(
    (page) =>
      void client.query(bookPageQuery(at.call, { ...at.page, page })).catch(() => undefined),
  );
}
