import { useEffect, useEffectEvent } from 'react';

/**
 * A page past the last (its last row moved away, a filter shrank the list) leads to the last page,
 * so the list never shows «nothing here» while it still has rows.
 */
export function usePageClamp(
  input: { page: number; pages: number; total: number },
  onPage: (page: number) => void,
) {
  const past = input.total > 0 && input.page > input.pages;
  const toLast = useEffectEvent(() => onPage(input.pages));
  useEffect(() => {
    if (past) toLast();
  }, [past]);
}
