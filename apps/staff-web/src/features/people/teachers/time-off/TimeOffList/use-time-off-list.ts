import type { TimeOff } from '@ab/shared';
import { useQuery } from '@tanstack/react-query';
import { useState } from 'react';
import { t, tzCity, useClock } from '@ab/web-kit';
import { timeOffQuery } from '@/features/people/teachers/api';
import {
  useLeaveLessonsOn,
  useLeavesToDecide,
} from '@/features/people/teachers/time-off/leave-lessons';
import { wholeDaysZone } from '@/features/people/teachers/time-off/time-off';
import type { DayZones } from '@/features/people/teachers/time-off/time-off.types';
import { useDayZone } from '@/features/people/teachers/time-off/use-day-zone';
import type { PendingDelete, TimeOffListProps } from './TimeOffList.types';

/** Whose hours an entry with hours shows, since the hint speaks of the teacher's days. */
const hoursNote = (rows: TimeOff[] = [], { tz, readerTz }: DayZones): string | null =>
  readerTz !== undefined && rows.some((off) => wholeDaysZone(off, { tz, readerTz }) === null)
    ? t.schedule.zoneNote.replace('{city}', tzCity(readerTz) ?? readerTz)
    : null;

export function useTimeOffList({ teacherId, tz }: TimeOffListProps) {
  const list = useQuery(timeOffQuery(teacherId));
  const on = useLeaveLessonsOn();
  const zone = useDayZone(tz);
  const toDecide = useLeavesToDecide()?.leaves ?? [];
  const clock = { ...useClock(), tz: zone.tz, readerTz: zone.readerTz };
  const [form, setForm] = useState<TimeOff | 'new' | null>(null);
  const [pending, setPending] = useState<PendingDelete | null>(null);
  return {
    clock,
    hint: zone.hint,
    hoursNote: hoursNote(list.data, zone),
    list,
    isEmpty: (rows: readonly unknown[]) => rows.length === 0,
    toDecideIn: (id: string) => toDecide.find((leave) => leave.time_off_id === id)?.left ?? 0,
    openAdd: () => setForm('new'),
    onEdit: on ? setForm : undefined,
    form: form && (form === 'new' ? {} : { off: form }),
    closeForm: () => setForm(null),
    pending,
    ask: setPending,
    cancel: () => setPending(null),
  };
}
