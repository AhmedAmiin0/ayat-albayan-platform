import { usePageHeld } from '@/core/nav/use-page-held';
import type { RefreshPageProps } from './RefreshPage.types';

/** While the page is busy nothing leaves it but another tab. */
export function useRefreshPage({ busy = false }: Pick<RefreshPageProps, 'busy'>) {
  usePageHeld(busy);
  return { busy };
}
