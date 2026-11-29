import { Field, Input, t } from '@ab/web-kit';
import type { TimeOffFieldsProps } from './TimeOffFields.types';

/** The first and last day off and the reason. */
export function TimeOffFields({ draft, set }: TimeOffFieldsProps) {
  return (
    <>
      {/* Whole days, picked (rule 6: never a typed time). Dates are LTR islands. */}
      <Field label={t.availability.startsAt}>
        {(p) => (
          <Input
            {...p}
            data-autofocus
            type="date"
            dir="ltr"
            value={draft.from}
            onChange={(e) => set({ from: e.target.value })}
          />
        )}
      </Field>
      <Field label={t.availability.endsAt}>
        {(p) => (
          <Input
            {...p}
            type="date"
            dir="ltr"
            value={draft.to}
            onChange={(e) => set({ to: e.target.value })}
          />
        )}
      </Field>
      <div className="sm:col-span-2">
        <Field label={t.availability.reason}>
          {(p) => (
            <Input {...p} value={draft.reason} onChange={(e) => set({ reason: e.target.value })} />
          )}
        </Field>
      </div>
    </>
  );
}
