import type { PaymentLinkView } from '@ab/shared';
import { router } from 'expo-router';
import { useState } from 'react';
import { t } from '@ab/mobile-kit';
import { useTreeBase } from '@/core/nav/tree-base';
import { familyChatHref } from '@/sales/sales/lib/sales-href';
import { linkErrorText, useLinkForPackage, useStripeOn } from '@/sales-subscribe';
import { unpaidPackageOf } from './unpaid-package';
import type { PackagePayLinkProps } from './PackagePayLink.types';

export function usePackagePayLink({ subscriptions, phone, mine }: PackagePayLinkProps) {
  const base = useTreeBase();
  const stripe = useStripeOn();
  const create = useLinkForPackage();
  const [link, setLink] = useState<PaymentLinkView | null>(null);
  const unpaid = unpaidPackageOf(subscriptions);
  const press = () => {
    if (unpaid) create.mutate(unpaid.id, { onSuccess: setLink });
  };
  return {
    shown: stripe && mine && unpaid !== undefined,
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
