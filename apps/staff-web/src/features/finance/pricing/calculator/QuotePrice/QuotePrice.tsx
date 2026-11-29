import { t } from '@ab/web-kit';
import { Money } from '@/features/finance/pricing/Money';
import type { QuotePriceProps } from './QuotePrice.types';
import { Savings } from './Savings';
import { useQuotePrice } from './use-quote-price';

/** The package price, per student when several share it, and its saving. */
export function QuotePrice({ quote: q }: QuotePriceProps) {
  const { captionId } = useQuotePrice();
  return (
    <figure aria-labelledby={captionId} className="grid gap-2 border-y border-rule py-3.5">
      <figcaption id={captionId} className="text-xs font-semibold text-ink-3">
        {t.pricing.packagePrice}
      </figcaption>
      <p className="flex flex-wrap items-baseline gap-x-2 text-lg font-semibold text-ink">
        <Money
          amount={q.price}
          currency={q.currency}
          numberClassName="font-display text-[44px] font-bold leading-none"
        />
        {q.students > 1 && (
          <span className="text-xs font-medium text-ink-3">{t.pricing.perStudent}</span>
        )}
      </p>
      <Savings q={q} />
    </figure>
  );
}
