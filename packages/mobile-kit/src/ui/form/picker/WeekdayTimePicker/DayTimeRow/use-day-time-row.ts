import { useState } from 'react';
import { rowHint, rowStatus, rowTitle, sheetTitle } from './day-time-row.helpers';
import type { DayTimeRowProps } from './DayTimeRow.types';

export function useDayTimeRow({ row, ctx, onPick }: DayTimeRowProps) {
  // A day just ticked has no time: its sheet opens at once (docs/75 mock).
  const [open, setOpen] = useState(row.pick.time === null);
  return {
    open,
    show: () => setOpen(true),
    hide: () => setOpen(false),
    title: rowTitle(row, ctx),
    sheetTitle: sheetTitle(row),
    hint: rowHint(row),
    status: rowStatus(row, ctx),
    pick: (time: string) => onPick(row.pick.weekday, time),
  };
}
