import { SalesChatActions } from '@/inbox/leads/sales/SalesChatActions';
import { SubscriptionPanel } from '@/inbox/subscription/SubscriptionPanel';
import type { ThreadPanelProps } from './ThreadPanel.types';

/** Under an admin's header: the sales actions for sales staff, else the subscription panel. */
export function ThreadPanel({ admin, sales, thread, query, phone }: ThreadPanelProps) {
  if (!admin) return null;
  return sales ? (
    <SalesChatActions thread={thread} />
  ) : (
    <SubscriptionPanel data={query.data} phone={phone} />
  );
}
