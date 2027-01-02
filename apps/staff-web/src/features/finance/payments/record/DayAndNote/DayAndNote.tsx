import { Field, Input } from '@ab/web-kit';
import { dateLabel } from '@/features/teaching/schedule';
import type { DayAndNoteProps } from './DayAndNote.types';

/** The day that money was paid on, in words under its field, and the note beside it. */
export function DayAndNote({ labels, form, set, today, dayError }: DayAndNoteProps) {
  return (
    <>
      <Field label={labels.day} hint={dateLabel(form.day)} error={dayError ?? undefined}>
        {(p) => (
          <Input
            {...p}
            type="date"
            dir="ltr"
            max={today}
            value={form.day}
            onChange={(e) => set({ day: e.target.value })}
          />
        )}
      </Field>
      <Field label={labels.note}>
        {(p) => <Input {...p} value={form.note} onChange={(e) => set({ note: e.target.value })} />}
      </Field>
    </>
  );
}
