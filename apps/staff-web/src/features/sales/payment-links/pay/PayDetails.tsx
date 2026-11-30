import type { PublicPaymentLink } from '@ab/shared';
import { Button, t } from '@ab/web-kit';
import { checkoutUrl } from '@/features/sales/payment-links/api';
import { equivalentOf, fillText, moneySlots } from '@/features/sales/payment-links/link-text';

const P = t.paymentLinks.pay;

interface Props {
  token: string;
  link: PublicPaymentLink;
  payable: boolean;
}

/** Pay now while payable is a navigation to the API's checkout. */
export function PayDetails({ token, link, payable }: Props) {
  const converted = equivalentOf(link);
  const known = link.original ?? link;
  return (
    <div className="grid gap-3 rounded-lg border border-rule bg-card p-5">
      <p className="text-body font-semibold text-ink">
        {fillText(P.greeting, { name: link.first_name })}
      </p>
      <p className="font-display text-[24px] font-bold leading-tight text-ink">
        {fillText(P.amount, moneySlots(known.amount, known.currency))}
      </p>
      {converted && <p className="text-sm text-ink-2">{fillText(P.converted, converted)}</p>}
      <p className="text-sm text-ink-2">
        {fillText(t.paymentLinks.lessons, { count: link.lessons })}
      </p>
      {payable && (
        <Button asChild size="lg" className="justify-self-stretch sm:justify-self-start">
          <a href={checkoutUrl(token)}>{P.button}</a>
        </Button>
      )}
    </div>
  );
}
