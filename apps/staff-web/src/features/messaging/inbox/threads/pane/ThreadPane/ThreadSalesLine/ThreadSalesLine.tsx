import { SalesFamilyLine } from '@/features/messaging/inbox/sales/SalesFamilyLine';
import type { ThreadSalesLineProps } from './ThreadSalesLine.types';

/** Sales: which children the chat is about, in the header's second row. */
export function ThreadSalesLine({ view }: ThreadSalesLineProps) {
  if (view.mode !== 'sales' || !view.people) return null;
  return <SalesFamilyLine phone={view.phone} people={view.people} lessons={view.context.lessons} />;
}
