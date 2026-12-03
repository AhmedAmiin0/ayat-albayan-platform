import { Field, Input, RadioChips, dateLabel, t } from '@ab/web-kit';
import { dayText } from '@/features/teaching/schedule/edit-time/edit-time-text';
import type { EditTimeDayProps } from './EditTimeDay.types';
import { editTimeDay } from './EditTimeDay.helpers';

export function EditTimeDay({ move, days, date, onDate }: EditTimeDayProps) {
  const { offChip, options, onOther } = editTimeDay(days, onDate);
  return move ? (
    <>
      <RadioChips
        scroll
        name="edit-time-day"
        legend={t.lessons.timeEdit.date}
        options={options}
        value={offChip(date) ? null : date}
        onChange={onDate}
      />
      <details open={offChip(date)} className="grid gap-2">
        <summary className="min-h-8 cursor-pointer text-sm font-semibold text-lapis">
          {t.lessons.timeEdit.otherDate}
        </summary>
        <Field label={t.lessons.timeEdit.otherDate} hint={dateLabel(date)}>
          {(p) => (
            <Input {...p} type="date" dir="ltr" min={days[0]} value={date} onChange={onOther} />
          )}
        </Field>
      </details>
    </>
  ) : (
    <div className="grid gap-0.5">
      <p className="text-sm font-semibold">{t.lessons.timeEdit.date}</p>
      <p className="text-sm">{dayText(date)}</p>
    </div>
  );
}
