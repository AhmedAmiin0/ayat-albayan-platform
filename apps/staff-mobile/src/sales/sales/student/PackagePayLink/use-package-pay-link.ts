import { EXISTING_LINK_PRICING } from '@ab/client-core';
import type { PaymentLinkView } from '@ab/shared';
import { router } from 'expo-router';
import { useState } from 'react';
import { t } from '@ab/mobile-kit';
import { useTreeBase } from '@/core/nav/tree-base';
import { familyChatHref } from '@/sales/sales/lib/sales-href';
import { linkErrorText, useLinkForPackage, useLinkQuote, useStripeOn } from '@/sales-subscribe';
import { payableOf, unpaidPackageOf, wantsLink } from './unpaid-package';
import type { PackagePayLinkProps } from './PackagePayLink.types';

export function usePackagePayLink({ data, phone, mine }: PackagePayLinkProps) {
  const base = useTreeBase();
  const stripe = useStripeOn();
  const create = useLinkForPackage();
  const [link, setLink] = useState<PaymentLinkView | null>(null);
  const unpaid = unpaidPackageOf(data.subscriptions);
  const wanted = wantsLink({ stripe, mine, unpaid });
  // The student file shows no price; the link quote lists the packages a link may pay, with it.
  const quote = useLinkQuote(wanted ? data.student.id : '', EXISTING_LINK_PRICING);
  const open = payableOf(quote.data, unpaid);
  const press = () => {
    if (open) create.mutate({ ...open, studentId: data.student.id }, { onSuccess: setLink });
  };
  return {
    shown: wanted && open !== undefined,
    link,
    phone: phone ?? '',
    label: t.paymentLinks.forPackage,
    busyLabel: t.paymentLinks.creating,
    note: t.paymentLinks.forPackageNote,
    busy: create.isPending,
    error: create.isError ? linkErrorText(create.error) : null,
    press,
    toChat: () => (phone ? router.push(familyChatHref(base, phone)) : undefined),
  };
}
