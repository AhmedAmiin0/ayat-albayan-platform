import { Field, Input, t } from '@ab/web-kit';
import type { TimeOffFieldsProps } from './TimeOffFields.types';

/** Whole days, picked (rule 6: never a typed time). Dates are LTR islands. */
export function TimeOffFields({ draft, errors, onChange }: TimeOffFieldsProps) {
  return (
    <>
      <Field label={t.availability.startsAt} error={errors.from}>
        {(p) => (
          <Input
            {...p}
            data-autofocus
            type="date"
            dir="ltr"
            value={draft.from}
            onChange={(e) => onChange({ from: e.target.value })}
          />
        )}
      </Field>
      <Field label={t.availability.endsAt} error={errors.to}>
        {(p) => (
          <Input
            {...p}
            type="date"
            dir="ltr"
            value={draft.to}
            onChange={(e) => onChange({ to: e.target.value })}
          />
        )}
      </Field>
      <div className="sm:col-span-2">
        <Field label={t.availability.reason}>
          {(p) => (
            <Input
              {...p}
              value={draft.reason}
              onChange={(e) => onChange({ reason: e.target.value })}
            />
          )}
        </Field>
      </div>
    </>
  );
}
