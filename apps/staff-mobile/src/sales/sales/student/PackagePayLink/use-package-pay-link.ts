import { EXISTING_LINK_PRICING } from '@ab/client-core';
import type { PaymentLinkView } from '@ab/shared';
import { router } from 'expo-router';
import { useState } from 'react';
import { t } from '@ab/mobile-kit';
import { useTreeBase } from '@/core/nav/tree-base';
import { familyChatHref } from '@/sales/sales/lib/sales-href';
import { linkErrorText, useLinkForPackage, useLinkQuote, useStripeOn } from '@/sales-subscribe';
import { unpaidPackageOf } from './unpaid-package';
import type { PackagePayLinkProps } from './PackagePayLink.types';

export function usePackagePayLink({ studentId, subscriptions, phone, mine }: PackagePayLinkProps) {
  const base = useTreeBase();
  const stripe = useStripeOn();
  const create = useLinkForPackage();
  const [link, setLink] = useState<PaymentLinkView | null>(null);
  const unpaid = unpaidPackageOf(subscriptions);
  const wanted = stripe && mine && unpaid !== undefined;
  // The student file shows no price: the link quote lists the open packages a link may pay, with it.
  const quote = useLinkQuote(wanted ? studentId : '', EXISTING_LINK_PRICING);
  const open = quote.data?.open_packages.find((p) => p.id === unpaid?.id);
  const press = () => {
    if (open) create.mutate({ ...open, studentId }, { onSuccess: setLink });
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
    toChat: () => phone !== null && router.push(familyChatHref(base, phone)),
  };
}
