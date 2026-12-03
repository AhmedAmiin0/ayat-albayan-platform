import { dayText } from '@/features/teaching/schedule/edit-time/edit-time-text';

/** A date outside the seven chips opens the other-date field; an emptied field keeps the day. */
export function editTimeDay(days: readonly string[], onDate: (date: string) => void) {
  return {
    offChip: (date: string) => !days.includes(date),
    options: days.map((d) => ({ value: d, label: dayText(d) })),
    onOther: (e: { target: { value: string } }) => e.target.value && onDate(e.target.value),
  };
}
