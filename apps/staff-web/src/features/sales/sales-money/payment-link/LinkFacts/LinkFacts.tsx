import { t } from '@ab/web-kit';
import { Amount } from '@/features/finance/subscriptions';
import { equivalentOf, fillText } from '@/features/sales/payment-links';
import type { LinkFactsProps } from './LinkFacts.types';

/** The agreed amount (with its card equivalent), the reference price and the url itself. */
export function LinkFacts({ link }: LinkFactsProps) {
  const equivalent = equivalentOf(link);
  return (
    <>
      <dl className="grid grid-cols-[auto_1fr] gap-x-4 gap-y-1.5 text-sm">
        <dt className="text-ink-3">{t.paymentLinks.web.agreed}</dt>
        <dd data-testid="link-amount" className="font-semibold">
          <Amount amount={link.amount} currency={link.currency} />
          {equivalent && (
            <span className="block text-xs font-normal text-ink-2">
              {fillText(t.paymentLinks.equalAmounts, equivalent)}
            </span>
          )}
        </dd>
        <dt className="text-ink-3">{t.paymentLinks.web.reference}</dt>
        <dd data-testid="link-reference" className="text-ink-2">
          <Amount amount={link.reference_price} currency={link.currency} />
        </dd>
      </dl>
      <p
        dir="ltr"
        className="break-all rounded-md border border-rule bg-sunk p-3 text-start text-sm"
      >
        {link.url}
      </p>
    </>
  );
}
