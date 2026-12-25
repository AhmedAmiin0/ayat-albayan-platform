import type { RouteOwner } from '@ab/catalog';
import { useHolds } from '@ab/mobile-kit';

/** Only the sales role holds self.sales: its wizard keeps a draft; everyone else books at once. */
export function useCourseMode(): RouteOwner {
  return useHolds('self.sales') ? 'sales' : 'admin';
}
