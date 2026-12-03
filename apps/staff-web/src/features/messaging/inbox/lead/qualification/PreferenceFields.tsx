import { tzChoices, tzOptionLabel } from '@ab/time';
import { Field, Select, tzCity, useClock, clockDir, ClockOptions, t } from '@ab/web-kit';
import { timeOptions } from '@/features/people/teachers';
import type { QualFieldsProps } from './QualificationFields';
import { AvailableDays } from './AvailableDays';

/** Times are picked from 30-minute selects, never typed (rule 6, R-LEAD-03). */
export function PreferenceFields({ form, errors, onChange }: QualFieldsProps) {
  const clock = useClock();
  const toggle = (day: number) =>
    onChange({
      available_days: form.available_days.includes(day)
        ? form.available_days.filter((d) => d !== day)
        : [...form.available_days, day].sort((a, b) => a - b),
    });
  const time = (key: 'preferred_from' | 'preferred_to', label: string) => (
    <Field label={label} error={errors[key]}>
      {(p) => (
        <Select
          {...p}
          dir={clockDir(clock)}
          className="tabular-nums"
          value={form[key]}
          onChange={(e) => onChange({ [key]: e.target.value })}
        >
          <option value="">—</option>
          <ClockOptions times={timeOptions(form[key])} />
        </Select>
      )}
    </Field>
  );

  return (
    <div className="grid gap-3">
      <AvailableDays days={form.available_days} onToggle={toggle} />
      <fieldset>
        <legend className="mb-1.5 text-sm font-semibold">{t.leads.preferredTime}</legend>
        <div className="grid grid-cols-2 gap-3">
          {time('preferred_from', t.availability.from)}
          {time('preferred_to', t.availability.to)}
        </div>
      </fieldset>
      <Field label={t.leads.tz} error={errors.tz}>
        {(p) => (
          <Select {...p} value={form.tz} onChange={(e) => onChange({ tz: e.target.value })}>
            <option value="">—</option>
            {tzChoices(form.tz).map((id) => (
              <option key={id} value={id}>
                {tzOptionLabel(id, tzCity(id))}
              </option>
            ))}
          </Select>
        )}
      </Field>
    </div>
  );
}
