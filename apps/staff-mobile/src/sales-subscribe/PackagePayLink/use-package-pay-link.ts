import { EXISTING_LINK_PRICING } from '@ab/client-core';
import type { PaymentLinkView } from '@ab/shared';
import { router } from 'expo-router';
import { useState } from 'react';
import { t } from '@ab/mobile-kit';
import { inTree, useTreeBase } from '@/core/nav/tree-base';
import { threadHref } from '@/inbox';
import {
  useLinkForPackage,
  useLinkQuote,
  useLinks,
} from '@/sales-subscribe/payment-link/link-api';
import { linkErrorText } from '@/sales-subscribe/payment-link/link-text';
import { useStripeOn } from '@/sales-subscribe/payment-link/use-stripe';
import { openLinkOf, payableOf, showsLink, unpaidPackageOf, wantsLink } from './unpaid-package';
import type { PackagePayLinkProps } from './PackagePayLink.types';

export function usePackagePayLink({ data, phone, mine }: PackagePayLinkProps) {
  const base = useTreeBase();
  const stripe = useStripeOn();
  const create = useLinkForPackage();
  const [made, setMade] = useState<PaymentLinkView | null>(null);
  const unpaid = unpaidPackageOf(data.subscriptions);
  const wanted = wantsLink({ stripe, mine, unpaid });
  // The student file shows no price; the link quote lists the packages a link may pay, with it.
  const quote = useLinkQuote(wanted ? data.student.id : '', EXISTING_LINK_PRICING);
  const open = payableOf(quote.data, unpaid);
  // One made earlier, or by someone else for an admin, shows again until it is paid or expires.
  const links = useLinks(wanted);
  const link = made ?? openLinkOf(links.data, unpaid);
  const press = () => {
    if (open) create.mutate({ ...open, studentId: data.student.id }, { onSuccess: setMade });
  };
  return {
    shown: showsLink({ wanted, open, busy: create.isPending, link }),
    link,
    phone: phone ?? '',
    label: t.paymentLinks.forPackage,
    busyLabel: t.paymentLinks.creating,
    note: t.paymentLinks.forPackageNote,
    busy: create.isPending,
    error: create.isError ? linkErrorText(create.error) : null,
    press,
    toChat: () => (phone ? router.push(inTree(base, threadHref(phone))) : undefined),
  };
}
