import { routeForm } from '@ab/client-core';
import { startDateEditMax, startDateEditMin, startDateEditRoutes } from '@ab/shared';
import { riyadhToday } from '@ab/time';
import { useSelector } from '@tanstack/react-form';
import { useId } from 'react';
import { t, useAppForm } from '@ab/web-kit';
import { moneyFormText } from '@/features/finance/subscriptions/format';
import { useEditStartDate } from '@/features/finance/subscriptions/start-date/use-edit-start-date';
import type { EditStartDateDialogProps } from './EditStartDateDialog.types';

/** Bounded as the server checks: a year back, or before today with lessons counted before. */
export function useEditStartDateDialog({ pkg, onSaved }: EditStartDateDialogProps) {
  const run = useEditStartDate({ subscriptionId: pkg.id, onSaved });
  const form = useAppForm(
    routeForm({
      route: startDateEditRoutes.edit,
      defaultValues: { startsOn: pkg.starts_on },
      send: (body) => run.mutateAsync(body.startsOn),
    }),
  );
  const cleared = useSelector(form.store, (s) => s.values.startsOn === '');
  const today = riyadhToday();
  return {
    form,
    formId: useId(),
    cleared,
    messages: moneyFormText(t.salesMoney.startDateEdit.errors),
    min: startDateEditMin(today),
    e: t.salesMoney.startDateEdit,
    max: startDateEditMax({ today, lessonsUsedBefore: pkg.lessons_used_before ?? 0 }),
  };
}
