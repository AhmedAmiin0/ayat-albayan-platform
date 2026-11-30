import { StatusChip, t } from '@ab/web-kit';
import { Money } from '@/features/finance/pricing/Money';
import type { SavingsProps } from './Savings.types';

/** Both numbers come from the API. */
export function Savings({ q }: SavingsProps) {
  if (q.insteadOf === null || q.savingsPct === null) return null;
  return (
    <p className="flex flex-wrap items-center gap-2 text-sm text-ink-3">
      <span>
        {t.pricing.insteadOf}{' '}
        <s>
          <Money amount={q.insteadOf} currency={q.currency} />
        </s>
      </span>
      <StatusChip tone="ok" size="sm" label={`${t.pricing.saveLabel} ${q.savingsPct}%`} />
    </p>
  );
}
