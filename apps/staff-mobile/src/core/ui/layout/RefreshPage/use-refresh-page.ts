import { useBackHeld } from '@/core/nav/use-back-held';
import type { RefreshPageProps } from './RefreshPage.types';

/** While the page is busy neither the arrow nor Android's back leaves it. */
export function useRefreshPage({ busy = false }: Pick<RefreshPageProps, 'busy'>) {
  useBackHeld(busy);
  return { busy };
}
