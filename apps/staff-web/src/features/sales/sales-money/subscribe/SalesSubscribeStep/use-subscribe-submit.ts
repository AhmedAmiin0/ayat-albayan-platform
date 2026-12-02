import type { SubmitEvent } from 'react';
import { useFormRequestId } from '@/features/finance/subscriptions';
import { startBody } from '@/features/sales/sales-money/subscribe/lib/start-body';
import type { SubmitDeps } from './SalesSubscribeStep.types';
import { startError } from './subscribe-view';

/** One clientRequestId per open form: a retry or second tap gets the first package (R-ASST-01). */
export function useSubscribeSubmit(deps: SubmitDeps) {
  const clientRequestId = useFormRequestId();
  const { studentId, online, pricing, bind, teacher, start, price, pay, save } = deps;
  const { canSet, today } = start;
  return (e: SubmitEvent) => {
    e.preventDefault();
    if (!studentId || save.isPending) return;
    const checked = startBody(start.shown, { canSet, today, lessonsTotal: deps.lessonsTotal });
    start.setError(startError(checked));
    const custom = price.check();
    if (!checked.ok || !custom) return;
    // The link never carries the chat's phone: online is for her own children only.
    if (online) {
      pay.submit({ ...checked.body, ...teacher.body });
      return;
    }
    const body = { studentId, pricing, ...custom, ...checked.body, ...teacher.body, ...bind };
    save.mutate({ ...body, clientRequestId });
  };
}
