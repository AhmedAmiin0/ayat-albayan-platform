import { Field, Input, t } from '@ab/web-kit';
import { currencySymbol } from '@/features/finance/subscriptions';
import { fillText } from '@/features/sales/payment-links';
import { LinkQuote } from './LinkQuote';
import { LinkTargetField } from './LinkTargetField';
import type { LinkPay } from './use-link-pay';

export function OnlinePayFields({ pay }: { pay: LinkPay }) {
  const { price, target } = pay;
  const currency = price ? currencySymbol(price.currency) : '';
  return (
    <>
      <LinkTargetField open={target.open} value={target.value} onChange={target.pick} />
      <LinkQuote
        price={price}
        minAmount={pay.minAmount}
        converted={target.pkg ? null : (pay.quote.data?.converted_from ?? null)}
        original={pay.original}
        fetching={pay.quote.isFetching}
        error={pay.quote.error}
        custom={pay.custom}
      />
      {price && pay.custom && (
        <Field
          label={fillText(t.paymentLinks.agreedAmount, { currency })}
          {...(pay.amountError ? { error: pay.amountError } : {})}
        >
          {(p) => (
            // Text, not type=number: Arabic-Indic digits typed on an Arabic keyboard still parse.
            <Input
              {...p}
              type="text"
              inputMode="decimal"
              dir="ltr"
              className="max-w-[220px] tabular-nums"
              value={pay.amount}
              onChange={(e) => pay.setAmount(e.target.value)}
            />
          )}
        </Field>
      )}
    </>
  );
}
