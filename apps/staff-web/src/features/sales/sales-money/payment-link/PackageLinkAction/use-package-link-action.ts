import { existingLinkBody } from '@ab/client-core';
import type { PaymentLinkView } from '@ab/shared';
import { useMutation, useQueryClient } from '@tanstack/react-query';
import { useState } from 'react';
import { createPackageLink, useStripeFeature } from '@/features/sales/payment-links';
import { paymentLinkKeys } from '@/features/sales/keys';
import type { PackageLinkActionProps } from './PackageLinkAction.types';

/** One clientRequestId per attempt: a retry of a failed call keeps it, a made link renews it. */
export function usePackageLinkAction({ pkg, chat }: PackageLinkActionProps) {
  const queryClient = useQueryClient();
  const stripe = useStripeFeature();
  const [attempt, setAttempt] = useState(() => crypto.randomUUID());
  const [link, setLink] = useState<PaymentLinkView | null>(null);
  const create = useMutation({
    mutationFn: createPackageLink,
    onSuccess: async (made) => {
      setLink(made);
      setAttempt(crypto.randomUUID());
      await queryClient.invalidateQueries({ queryKey: paymentLinkKeys.all });
    },
  });
  return {
    stripe,
    link,
    pending: create.isPending,
    error: create.error,
    make: () => create.mutate(existingLinkBody(pkg, attempt)),
    phone: chat?.phone,
    canSend: chat?.canSend ?? false,
    converted: link !== null && link.currency !== pkg.currency,
    closeLink: () => setLink(null),
    dismissError: create.reset,
  };
}
