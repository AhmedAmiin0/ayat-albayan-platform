import {
  existingLinkBody,
  packageKey,
  paymentLinkCalls,
  requestIdFor,
  type ExistingLinkPackage,
} from '@ab/client-core';
import type { PaymentLinkCreate, PaymentLinkView } from '@ab/shared';
import type { SubscriptionPricing } from '@ab/money';
import {
  keepPreviousData,
  skipToken,
  useMutation,
  useQuery,
  useQueryClient,
} from '@tanstack/react-query';
import { useEffect, useState } from 'react';
import { call } from '@ab/mobile-kit';
import { requestId } from '@/core/lib/http/request-id';
import { salesKeys, studentKeys } from '@/core/lib/keys';

// docs/30: requires FEATURE_STRIPE (test or live).

const links = paymentLinkCalls(call);

/**
 * POST /sales/payment-links/quote: the reference price and the admin's cap. Keyed by its body;
 * nothing is asked without a pricing (no length chosen).
 */
export function useLinkQuote(studentId: string, pricing: SubscriptionPricing | null) {
  return useQuery({
    queryKey: salesKeys.linkQuote(studentId, pricing),
    queryFn: studentId && pricing ? () => links.quote({ studentId, pricing }) : skipToken,
    placeholderData: pricing ? keepPreviousData : undefined,
  });
}

/**
 * POST /sales/payment-links with one clientRequestId per student and pricing on the open form
 * (rule 8): a retry replays the same link, a sibling's never gets the first child's link.
 */
export function useCreateLink() {
  const client = useQueryClient();
  const [idFor] = useState(() => requestIdFor(requestId));
  return useMutation({
    mutationFn: (body: Omit<PaymentLinkCreate, 'clientRequestId'>) =>
      links.create({ ...body, clientRequestId: idFor(packageKey(body)) }),
    onSettled: () => client.invalidateQueries({ queryKey: salesKeys.linkList() }),
  });
}

/** POST /sales/payment-links with a subscriptionId: a card link for an existing unpaid package. */
export function useLinkForPackage() {
  const client = useQueryClient();
  // One request key per package, kept while the form lives: a retry of the same package replays.
  const [idFor] = useState(() => requestIdFor(requestId));
  return useMutation({
    mutationFn: (pkg: ExistingLinkPackage) => links.create(existingLinkBody(pkg, idFor(pkg.id))),
    // The link may have converted the package to SAR: its quote, the student file and the family's
    // owed packages are stale with it.
    onSettled: (_made, _error, pkg) =>
      Promise.all([
        client.invalidateQueries({ queryKey: salesKeys.links }),
        client.invalidateQueries({ queryKey: salesKeys.student(pkg.studentId) }),
        client.invalidateQueries({ queryKey: studentKeys.one(pkg.studentId) }),
        client.invalidateQueries({ queryKey: salesKeys.families }),
      ]),
  });
}

/** GET /sales/payment-links: hers, newest first; everyone's for an admin. */
export function useLinks(enabled = true) {
  return useQuery({
    queryKey: salesKeys.linkList(),
    queryFn: () => links.list(),
    enabled,
  });
}

const byToken = (rows: PaymentLinkView[] | undefined, token: string) =>
  token ? rows?.find((link) => link.url.endsWith(`/pay/${token}`)) : undefined;

const WAIT_MS = 60_000;

/**
 * Back from Stripe (/pay-done): the link of `token` among hers (GET /sales/payment-links: only the links she
 * made, all for an admin), from our API, never from Stripe. While `wait` and the link is still open (the
 * webhook may land after Stripe's redirect) it asks again every 2 s, for a minute at most; then `timedOut`
 * (the screen says so) until `retry` asks at once and waits another minute.
 */
export function useLinkByToken(token: string, wait: boolean) {
  const [timedOut, setTimedOut] = useState(false);
  useEffect(() => {
    if (!wait || timedOut) return undefined;
    const timer = setTimeout(() => setTimedOut(true), WAIT_MS);
    return () => clearTimeout(timer);
  }, [wait, timedOut]);
  const query = useQuery({
    queryKey: salesKeys.linkList(),
    queryFn: () => links.list(),
    refetchInterval: (q) =>
      wait && !timedOut && byToken(q.state.data, token)?.status === 'open' ? 2000 : false,
  });
  const retry = () => {
    setTimedOut(false);
    void query.refetch();
  };
  return { ...query, link: byToken(query.data, token), timedOut, retry };
}

/** POST /sales/payment-links/:id/cancel (409 link_not_open). */
export function useCancelLink() {
  const client = useQueryClient();
  return useMutation({
    mutationFn: (id: string) => links.cancel(id),
    onSettled: () => client.invalidateQueries({ queryKey: salesKeys.linkList() }),
  });
}
