import { checkedRouteForm } from '@ab/client-core';
import { usedBeforeRoutes } from '@ab/shared';
import { useSelector } from '@tanstack/react-form';
import { t, useAppForm } from '@ab/web-kit';
import { moneyFormText } from '@/features/finance/subscriptions/format';
import { usedBeforeIssues } from '@/features/finance/subscriptions/used-before/used-before-issues';
import type { EditFormProps } from './EditForm.types';

/** Starts from min(stored, max); save only for another number than the stored one. */
export function useEditForm({ state, run }: EditFormProps) {
  const from = state.lessons_used_before;
  const form = useAppForm(
    checkedRouteForm({
      route: usedBeforeRoutes.edit,
      defaultValues: { lessonsUsedBefore: Math.min(from, state.max) },
      send: (body) => run.mutateAsync(body.lessonsUsedBefore),
      check: (value) => usedBeforeIssues(value, state.max),
    }),
  );
  const same = useSelector(form.store, (s) => s.values.lessonsUsedBefore === from);
  const steps = { less: t.salesMoney.usedBeforeLess, more: t.salesMoney.usedBeforeMore };
  const e = t.salesMoney.usedBeforeEdit;
  return { form, from, same, e, steps, messages: moneyFormText(e.errors) };
}
