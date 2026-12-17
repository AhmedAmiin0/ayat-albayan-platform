import { Button } from '@ab/web-kit';
import { Amount } from '@/features/finance/subscriptions/balance/Amount';
import type { PriceChangedProps } from './PriceChanged.types';
import { usePriceChanged } from './use-price-changed';

/** Nothing is saved at a price the admin did not see: the new one is shown and confirmed. */
export function PriceChanged({ quote, busy, onConfirm }: PriceChangedProps) {
  const { pc, titleId } = usePriceChanged();
  return (
    <div
      role="alert"
      aria-labelledby={titleId}
      className="grid gap-2 rounded-md border border-act/25 bg-act-soft p-3"
    >
      <p id={titleId} className="font-semibold text-ink">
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
