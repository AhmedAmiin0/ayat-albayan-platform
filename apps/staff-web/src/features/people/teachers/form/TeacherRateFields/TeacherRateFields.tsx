import { Field, Input, t } from '@ab/web-kit';
import { RATE_FIELDS } from '@/features/people/teachers/form/teacher-form';
import type { TeacherRateFieldsProps } from './TeacherRateFields.types';

/** The per-duration rates (R-TCH-01). */
export function TeacherRateFields({ form, set }: TeacherRateFieldsProps) {
  return (
    <fieldset className="sm:col-span-full">
      <legend className="mb-2 text-xs font-semibold text-ink-2">{t.teachers.rates}</legend>
      <div className="grid grid-cols-2 gap-4 sm:grid-cols-4">
        {RATE_FIELDS.map(({ key, label }) => (
          <Field key={key} label={label}>
            {(p) => (
              <Input
                {...p}
                type="number"
                min={0}
                step={1}
                className="tabular-nums"
                value={form[key]}
                onChange={(e) => set(key, e.target.value)}
              />
            )}
          </Field>
        ))}
      </div>
    </fieldset>
  );
}
