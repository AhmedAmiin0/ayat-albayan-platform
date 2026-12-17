import { ClockOptions, Field, Input, Select, t } from '@ab/web-kit';
import type { MoveFieldsProps } from './MoveFields.types';

/** The day (from today on) and a 15-minute time, side by side from 640px. */
export function MoveFields({ value, set, times, floor }: MoveFieldsProps) {
  const w = t.teacherLessonPanel;
  return (
    <div className="grid gap-3 sm:grid-cols-2">
      <Field label={w.date}>
        {(f) => (
          <Input
            {...f}
            type="date"
            dir="ltr"
            min={floor}
            value={value.date}
            onChange={(e) => set({ date: e.target.value })}
          />
        )}
      </Field>
      <Field label={w.time}>
        {(f) => (
          <Select {...f} value={value.time} onChange={(e) => set({ time: e.target.value })}>
            <ClockOptions times={times} />
          </Select>
        )}
      </Field>
    </div>
  );
}
