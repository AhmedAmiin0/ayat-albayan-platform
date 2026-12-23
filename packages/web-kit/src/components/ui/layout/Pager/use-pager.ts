import { pageCount } from '@ab/web-kit/components/ui/layout/page-list';
import { usePageClamp } from '@ab/web-kit/components/ui/layout/use-page-clamp';
import type { PagerProps } from './Pager.types';

export function usePager({ page, total, pageSize, onPage }: PagerProps) {
  const pages = pageCount(total, pageSize);
  usePageClamp({ page, pages, total }, onPage);
  return { pages };
}
