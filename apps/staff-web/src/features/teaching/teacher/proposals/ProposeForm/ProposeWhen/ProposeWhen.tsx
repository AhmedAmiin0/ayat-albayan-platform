import { ClockOptions, Field, Input, Select, t } from '@ab/web-kit';
import type { ProposeWhenProps } from './ProposeWhen.types';

export function ProposeWhen({ today, date, setDate, time, setTime, dir, times }: ProposeWhenProps) {
  return (
    <div className="grid gap-3 sm:grid-cols-2">
      <Field label={t.teacherDash.propose.date}>
        {(p) => (
          <Input
            {...p}
            type="date"
            dir="ltr"
            min={today}
            value={date}
            onChange={(e) => setDate(e.target.value)}
          />
        )}
      </Field>
      <Field label={t.teacherDash.propose.time}>
        {(p) => (
          <Select {...p} dir={dir} value={time} onChange={(e) => setTime(e.target.value)}>
            <ClockOptions times={times} />
          </Select>
        )}
      </Field>
    </div>
  );
}
