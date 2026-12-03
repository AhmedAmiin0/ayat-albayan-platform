import type { ThreadView } from '@ab/shared';
import { t } from '@ab/mobile-kit';
import { PillButton } from '@/core/ui/primitives/PillButton';
import { useSalesChatMoney } from './use-sales-chat-money';

/** One money pill on a family chat (R-ASST-01/04); needs self.sales_money, never on a lead. */
export function SalesChatMoney({ thread }: { thread: ThreadView | null }) {
  const m = useSalesChatMoney(thread);
  if (!m.shown) return null;
  return (
    <>
      <PillButton label={m.label} onPress={m.subscribe} />
      {m.owed ? <PillButton label={t.salesMoney.recordTransfer} onPress={m.transfer} /> : null}
    </>
  );
}
