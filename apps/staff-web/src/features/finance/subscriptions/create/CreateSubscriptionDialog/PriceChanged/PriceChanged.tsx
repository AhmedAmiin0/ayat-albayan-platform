import { Button, t } from '@ab/web-kit';
import { Amount } from '@/features/finance/subscriptions/balance/Amount';
import type { PriceChangedProps } from './PriceChanged.types';

/** Nothing is saved at a price the admin did not see: the new one is shown and confirmed. */
export function PriceChanged({ quote, busy, onConfirm }: PriceChangedProps) {
  const pc = t.priceVersions.priceChanged;
  return (
    <div
      role="alert"
      aria-labelledby="price-changed-title"
      className="grid gap-2 rounded-md border border-act/25 bg-act-soft p-3"
    >
      <p id="price-changed-title" className="font-semibold text-ink">
        {pc.title}
      </p>
      <p className="text-sm text-pretty text-ink-2">{pc.body}</p>
      <p className="font-display text-h4 font-bold text-ink">
        <Amount amount={quote.afterDiscount} currency={quote.currency} />
      </p>
      <Button
        type="button"
        variant="secondary"
        className="justify-self-start"
        disabled={busy}
        onClick={onConfirm}
      >
        {pc.confirm}
      </Button>
    </div>
  );
}
