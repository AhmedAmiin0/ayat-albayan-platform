import { useMutation, useQueryClient } from '@tanstack/react-query';
import { useId, useState, type SubmitEvent } from 'react';
import { Button, Dialog, Field, Input, Ltr, t } from '@ab/web-kit';
import { createSubscription, MONEY_KEY } from '@/features/finance/subscriptions/api';
import { CustomAmountToggle } from '@/features/finance/subscriptions/custom-price/CustomAmountToggle';
import { CustomPriceField } from '@/features/finance/subscriptions/custom-price/CustomPriceField';
import { useCustomPrice } from '@/features/finance/subscriptions/custom-price/use-custom-price';
import { NoCommissionNote } from '@/features/finance/subscriptions/create/NoCommissionNote';
import {
  INITIAL_PRICING,
  pricingLessons,
  type PricingForm,
} from '@/features/finance/subscriptions/create/pricing-form';
import { PricingFields } from '@/features/finance/subscriptions/create/PricingFields';
import { QuotePreview } from '@/features/finance/subscriptions/create/QuotePreview';
import { StudentPicker } from '@/features/finance/subscriptions/create/StudentPicker';
import type { StudentLabel as PickedStudent } from '@ab/shared';
import { UsedBeforeField } from '@/features/finance/subscriptions/create/UsedBeforeField';
import { useFormRequestId } from '@/features/finance/subscriptions/create/use-form-request-id';
import { useStartDay } from '@/features/finance/subscriptions/create/use-start-day';
import {
  usePricingBody,
  useSubscriptionQuote,
} from '@/features/finance/subscriptions/create/use-subscription-quote';

import { CancelUnpaid } from './CancelUnpaid';
import { SaveFailure } from './SaveFailure';

type Props = {
  /** Preset from the student profile; otherwise the admin picks one. */
  student?: PickedStudent;
  /** The calculator's first inputs (a renewal starts from the last package); else the defaults. */
  initial?: PricingForm;
  onClose: () => void;
  onSaved: () => void;
};

/** Priced by the API's quote (R-SUB-01); a past start with set_start_date asks used lessons. */
export function CreateSubscriptionDialog({ student: preset, initial, onClose, onSaved }: Props) {
  const queryClient = useQueryClient();
  const formId = useId();
  const [student, setStudent] = useState<PickedStudent | null>(preset ?? null);
  const [form, setForm] = useState<PricingForm>(initial ?? INITIAL_PRICING);
  const [notes, setNotes] = useState('');
  const [cancelId, setCancelId] = useState<string | null>(null);
  const pricing = usePricingBody(form);
  const quote = useSubscriptionQuote(student?.id ?? '', pricing);
  const price = useCustomPrice({ quote: quote.data, active: student !== null });
  const { startsOn, pickDay, usedBefore, extra } = useStartDay(pricingLessons(pricing));
  const clientRequestId = useFormRequestId();
  const save = useMutation({
    mutationFn: createSubscription,
    onSuccess: async () => {
      await queryClient.invalidateQueries({ queryKey: MONEY_KEY });
      onSaved();
    },
  });
  const submit = (e: SubmitEvent) => {
    e.preventDefault();
    const custom = price.check();
    if (!student || !startsOn || !custom) return;
    const notesBody = { notes: notes.trim() || null };
    const body = { studentId: student.id, pricing, startsOn, ...notesBody, ...extra, ...custom };
    save.mutate({ ...body, clientRequestId });
  };
  return (
    <>
      <Dialog
        title={t.subscriptions.new}
        onClose={onClose}
        actions={
          <>
            <Button type="button" variant="ghost" onClick={onClose}>
              {t.common.cancel}
            </Button>
            <Button type="submit" form={formId} disabled={!student || save.isPending}>
              {save.isPending ? t.common.saving : t.common.save}
            </Button>
          </>
        }
      >
        <form id={formId} className="grid gap-5" onSubmit={submit} noValidate>
          {student ? (
            <p className="flex flex-wrap items-baseline gap-2 text-sm">
              <span className="text-ink-3">{t.subscriptions.student}</span>
              <span className="font-semibold text-ink">{student.name}</span>
              <Ltr className="text-xs text-ink-3">{student.code ?? ''}</Ltr>
              {!preset && (
                <Button type="button" variant="ghost" size="sm" onClick={() => setStudent(null)}>
                  {t.common.edit}
                </Button>
              )}
            </p>
          ) : (
            <StudentPicker onPick={setStudent} />
          )}
          <PricingFields form={form} set={(patch) => setForm((f) => ({ ...f, ...patch }))} />
          {student && <QuotePreview studentId={student.id} pricing={pricing} />}
          {student && <CustomAmountToggle {...price.toggle} />}
          <CustomPriceField price={price} />
          <div className="grid gap-4 sm:grid-cols-2">
            <Field label={t.subscriptions.startsOn}>
              {(p) => (
                <Input
                  {...p}
                  type="date"
                  dir="ltr"
                  value={startsOn}
                  onChange={(e) => pickDay(e.target.value)}
                  required
                />
              )}
            </Field>
            <Field label={t.subscriptions.notes}>
              {(p) => <Input {...p} value={notes} onChange={(e) => setNotes(e.target.value)} />}
            </Field>
          </div>
          <NoCommissionNote startsOn={startsOn} usedBefore={usedBefore.value} />
          <UsedBeforeField
            shown={usedBefore.shown}
            value={usedBefore.value}
            max={usedBefore.max}
            onChange={usedBefore.set}
          />
          {save.isError && (
            <SaveFailure
              error={save.error}
              studentName={student?.name}
              onStartFrom={pickDay}
              onCancelUnpaid={setCancelId}
            />
          )}
        </form>
      </Dialog>
      {cancelId && (
        <CancelUnpaid
          subscriptionId={cancelId}
          studentName={student?.name ?? ''}
          onClose={() => setCancelId(null)}
          onDone={() => {
            setCancelId(null);
            save.reset();
          }}
        />
      )}
    </>
  );
}
