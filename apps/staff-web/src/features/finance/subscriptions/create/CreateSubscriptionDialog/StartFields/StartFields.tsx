import { Field, Input, t } from '@ab/web-kit';
import { NoCommissionNote } from '@/features/finance/subscriptions/create/NoCommissionNote';
import { UsedBeforeField } from '@/features/finance/subscriptions/create/UsedBeforeField';
import type { StartFieldsProps } from './StartFields.types';

/** The start day and notes, then what a past start asks: the commission note and used lessons. */
export function StartFields({ start, notes, setNotes }: StartFieldsProps) {
  const { startsOn, pickDay, usedBefore } = start;
  return (
    <>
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
    </>
  );
}
