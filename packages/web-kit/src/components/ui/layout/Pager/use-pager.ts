import { useEffect, useEffectEvent } from 'react';
import { pageCount } from '@ab/web-kit/components/ui/layout/page-list';
import type { PagerProps } from './Pager.types';

/**
 * A page past the last (its last row moved away, a filter shrank the list) leads to the last page,
 * so the list never shows «nothing here» while it still has rows.
 */
export function usePager({ page, total, pageSize, onPage }: PagerProps) {
  const pages = pageCount(total, pageSize);
  const past = total > 0 && page > pages;
  const toLast = useEffectEvent(() => onPage(pages));
  useEffect(() => {
    if (past) toLast();
  }, [past]);
  return { pages };
}
