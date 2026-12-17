import { Field, Input, t } from '@ab/web-kit';
import { NoCommissionNote } from '@/features/finance/subscriptions/create/NoCommissionNote';
import { UsedBeforeField } from '@/features/finance/subscriptions/create/UsedBeforeField';
import type { StartFieldsProps } from './StartFields.types';

/** The first day and notes; a past first day asks the lessons used before the platform. */
export function StartFields({ day, notes, onNotes }: StartFieldsProps) {
  return (
    <>
      <div className="grid gap-4 sm:grid-cols-2">
        <Field label={t.subscriptions.startsOn}>
          {(p) => (
            <Input
              {...p}
              type="date"
              dir="ltr"
              value={day.startsOn}
              onChange={(e) => day.pickDay(e.target.value)}
              required
            />
          )}
        </Field>
        <Field label={t.subscriptions.notes}>
          {(p) => <Input {...p} value={notes} onChange={(e) => onNotes(e.target.value)} />}
        </Field>
      </div>
      <NoCommissionNote startsOn={day.startsOn} usedBefore={day.usedBefore.value} />
      <UsedBeforeField
        shown={day.usedBefore.shown}
        value={day.usedBefore.value}
        max={day.usedBefore.max}
        onChange={day.usedBefore.set}
      />
    </>
  );
}
