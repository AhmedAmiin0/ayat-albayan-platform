import type { LinkOriginal } from '@ab/shared';
import { FormAlert, t } from '@ab/web-kit';
import {
  convertedText,
  fillText,
  moneySlots,
  paymentLinkErrorText,
} from '@/features/sales/payment-links';

interface Props {
  /** The price the agreed amount starts from: the open package's own, or the calculator's. */
  price: { reference: number; currency: string } | null;
  /** The admin's lowest amount for that price; null = no cap. */
  minAmount: number | null;
  /** The currency a new package was converted to SAR from; null when none or an open package. */
  converted: string | null;
  /** The calculator price in that original currency; absent from an older API. */
  original?: LinkOriginal | null | undefined;
  fetching: boolean;
  error: unknown;
  /** With a custom amount, the admin's lowest amount is shown too. */
  custom: boolean;
}

export function LinkQuote({
  price,
  minAmount,
  converted,
  original,
  fetching,
  error,
  custom,
}: Props) {
  if (error) return <FormAlert>{paymentLinkErrorText(error)}</FormAlert>;
  return (
    <figure
      aria-live="polite"
      aria-busy={fetching}
      className="grid gap-1 border-y border-rule py-3"
    >
      {price ? (
        <>
          <p className="text-sm font-semibold text-ink">
            {fillText(t.paymentLinks.referencePrice, moneySlots(price.reference, price.currency))}
          </p>
          {converted !== null && (
            <p className="text-xs text-ink-3">
              {convertedText({ amount: price.reference, currency: price.currency, original })}
            </p>
          )}
          {custom && minAmount !== null && (
            <p className="text-xs text-ink-3">
              {fillText(t.paymentLinks.minAmount, moneySlots(minAmount, price.currency))}
            </p>
          )}
        </>
      ) : (
        <p className="text-sm text-ink-3">{t.common.loading}</p>
      )}
    </figure>
  );
}
