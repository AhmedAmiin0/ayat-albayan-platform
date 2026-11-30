import { FormAlert, Toast, t } from '@ab/web-kit';
import { BalanceDetails } from '@/features/finance/subscriptions/balance/BalanceDetails';
import { BalanceDialog } from './BalanceDialog';
import { BalanceHead } from './BalanceHead';
import type { BalanceCardProps } from './BalanceCard.types';
import { useBalanceCard } from './use-balance-card';

/** Packages on the profile (R-SUB-01/02/03); cancel only when made by mistake with nothing paid. */
export function BalanceCard({ student }: BalanceCardProps) {
  const card = useBalanceCard(student.id);
  if (card.isError) return <FormAlert className="mb-6">{t.common.error}</FormAlert>;
  const { view, current } = card;
  return (
    <section aria-labelledby="balance-title" className="mb-6 grid gap-2 border-b border-rule pb-5">
      <BalanceHead view={view} current={current} owes={card.owes} open={card.open} />
      {view && !current && <p className="text-sm text-ink-3">{t.subscriptions.empty}</p>}
      {view && current && <BalanceDetails view={view} current={current} />}
      <BalanceDialog card={card} student={student} />
      {card.toast && <Toast message={card.toast} onDismiss={card.dismissToast} />}
    </section>
  );
}
