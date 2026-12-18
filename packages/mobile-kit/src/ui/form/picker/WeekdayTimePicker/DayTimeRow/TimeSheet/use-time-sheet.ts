import type { PartOfDay } from '@ab/schedule';
import { useState } from 'react';
import { t } from '../../../../../../lib/i18n/i18n';
import { cityOf } from '../../../../../../lib/time/slots/slot-text';
import { chipBox } from '../../weekday-time-picker.style';
import { besideTimes } from './beside-times';
import {
  busyNotes,
  chipOf,
  emptyLine,
  firstPart,
  partPills,
  partTimes,
  weekTimesOf,
} from './time-sheet.helpers';
import type { TimeSheetProps } from './TimeSheet.types';

export function useTimeSheet({ row, ctx }: TimeSheetProps) {
  const [chosen, setPart] = useState<PartOfDay | null>(null);
  const times = weekTimesOf(row, ctx);
  const part = chosen ?? firstPart(row, ctx, times);
  const shown = partTimes(times, part);
  return {
    testID: `time-sheet-${row.pick.weekday}`,
    part,
    setPart,
    parts: partPills(times),
    chips: shown.map((one) => chipOf(one, ctx)),
    box: chipBox(shown.length),
    notes: busyNotes(shown, ctx),
    beside: besideTimes(row, ctx),
    zone: t.booking.tzNote.replace('{city}', cityOf(ctx.tz)),
    empty: emptyLine(ctx, times.length),
  };
}
