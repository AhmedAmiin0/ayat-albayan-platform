import { useMutation, useQueryClient } from '@tanstack/react-query';
import { useId, useState, type SubmitEvent } from 'react';
import { Button, Field, FormAlert, Input, Dialog, t } from '@ab/web-kit';
import { MONEY_KEY } from '@/features/finance/subscriptions/api';
import { useBookedLessons } from '@/features/finance/subscriptions/cancel/package-cancel-check';
import { apiErrorText } from '@/features/finance/subscriptions/format';

export type CancelBody = { reason?: string };

type Props = {
  /** The package: its booked lessons are counted in the confirmation. */
  subscriptionId: string;
  label: string;
  /** The booked lessons the API cancelled with the package (admin or sales cancel). */
  cancel: (body: CancelBody) => Promise<number>;
  /** What a cancel makes stale (default MONEY_KEY: the admin's money; the sales chat passes its own). */
  staleKey?: readonly unknown[];
  onClose: () => void;
  onDone: (message: string) => void;
};

const doneText = (lessons: number): string =>
  lessons > 0
    ? t.subscriptions.cancel.doneLessons.replace('{n}', String(lessons))
    : t.subscriptions.cancel.done;

/** Cancelled, never deleted; the API refuses a package with money or lessons (409). */
export function CancelPackageDialog(props: Props) {
  const { subscriptionId, label, cancel, staleKey = MONEY_KEY, onClose, onDone } = props;
  const booked = useBookedLessons(subscriptionId);
  const formId = useId();
  const queryClient = useQueryClient();
  const [reason, setReason] = useState('');
  const run = useMutation({
    mutationFn: cancel,
    onSuccess: async (lessons) => {
      await queryClient.invalidateQueries({ queryKey: staleKey });
      onDone(doneText(lessons));
    },
  });
  const submit = (e: SubmitEvent) => {
    e.preventDefault();
    const text = reason.trim();
    run.mutate(text ? { reason: text } : {});
  };
  return (
    <Dialog
      title={t.subscriptions.cancel.title}
      onClose={onClose}
      actions={
        <>
          <Button type="button" variant="ghost" onClick={onClose}>
            {t.common.back}
          </Button>
          <Button type="submit" form={formId} variant="danger" disabled={run.isPending}>
            {t.subscriptions.cancel.confirm}
          </Button>
        </>
      }
    >
      <form id={formId} className="grid gap-4" onSubmit={submit} noValidate>
        <p className="text-sm font-semibold text-ink">{label}</p>
        <p className="text-sm text-ink-2">{t.subscriptions.cancel.body}</p>
        {booked > 0 && (
          <p className="text-sm font-semibold text-danger">
            {t.subscriptions.cancel.lessons.replace('{n}', String(booked))}
          </p>
        )}
        <Field label={t.subscriptions.cancel.reason}>
          {(p) => (
            <Input
              {...p}
              value={reason}
              maxLength={500}
              onChange={(e) => setReason(e.target.value)}
            />
          )}
        </Field>
        {run.isError && (
          <FormAlert>{apiErrorText(run.error, t.subscriptions.cancel.errors)}</FormAlert>
        )}
      </form>
    </Dialog>
  );
}
