import { patchRow, rowsFromPicks, useServerNow, type LessonRow } from '@ab/client-core';
import type { SlotsResponse } from '@ab/schedule';
import { useState } from 'react';
import { t, tzCity } from '@ab/web-kit';
import { draftPicks, withPicks, type BookingDraft } from '@/features/teaching/booking/draft/draft';
import type { RowsCtx } from '@/features/teaching/booking/steps/slots/lesson-rows/LessonRow';
import { rowErrors, rowPicks } from '@/features/teaching/booking/steps/slots/lesson-rows/row-state';
import {
  rowBounds,
  rowsOpen,
  slotsWindow,
} from '@/features/teaching/booking/steps/slots/lesson-rows/row-window';
import { useRowSlots } from '@/features/teaching/booking/steps/slots/lesson-rows/use-row-slots';
import type { LessonRowsProps, LessonRowsView, RowsAt } from './LessonRows.types';

const EMPTY: LessonRow = { date: '', time: '' };
/** The admin adds at most a day per weekday. */
const MAX_DAYS = 7;

/** A course takes one up to its days a week (courseDaysFit); the admin a day per weekday. */
const mostRows = (course: BookingDraft['course']): number => course?.perWeek ?? MAX_DAYS;

/** The first rows: the draft's picks, padded to the course's days a week (else one row). */
function firstRows(draft: BookingDraft): LessonRow[] {
  const picks = draftPicks(draft);
  return rowsFromPicks(picks, draft.tz, draft.course?.perWeek ?? Math.max(picks.length, 1));
}

/** The teacher's zone: the slot data's, else the picked teacher's. */
const teacherZone = (
  data: SlotsResponse | undefined,
  teacher: BookingDraft['teacher'],
): string | null => data?.teacher_tz ?? teacher?.tz ?? null;

/** The rows' slot data (the teacher's grid over their week) and what every row shares. */
function useRowsCtx(draft: BookingDraft, at: RowsAt) {
  const { rows, opens, now } = at;
  const { tz, teacher } = draft;
  const window = slotsWindow(rows, { opens, tz, now });
  const slots = useRowSlots({
    teacherId: teacher?.id ?? '',
    durationMin: draft.durationMin,
    studentIds: draft.students.map((s) => s.id),
    excludeLessonId: draft.trialDate?.upcomingId ?? undefined,
    window,
  });
  const ctx: RowsCtx = {
    tz,
    durationMin: draft.durationMin,
    now,
    data: slots.data,
    teacherTz: teacherZone(slots.data, teacher),
    bounds: rowBounds(opens),
    until: window.to.toISOString(),
  };
  return { ctx, failed: slots.isError };
}

/** The rows' state, read against the server's «now» (docs/57 R16), and the admin's edits. */
export function useLessonRows({ draft, onChange }: LessonRowsProps): LessonRowsView {
  const now = useServerNow();
  const { tz, course } = draft;
  const [rows, setRows] = useState(() => firstRows(draft));
  const opens = rowsOpen(course?.startsOn ?? null, tz, now);
  const { ctx, failed } = useRowsCtx(draft, { rows, opens, now });
  const update = (next: LessonRow[]) => {
    setRows(next);
    onChange(withPicks(rowPicks(next, { tz, now })));
  };
  const removable = rows.length > 1;
  const errors = rowErrors(rows, { tz, now });
  const remove = (index: number) => update(rows.filter((_, j) => j !== index));
  return {
    intro: t.lessonTimes.intro.replace('{city}', tzCity(tz) ?? tz),
    failed,
    rows,
    ctx,
    errorAt: (index) => errors.get(index),
    handlersAt: (index) => ({
      change: (p) => update(patchRow(rows, index, p)),
      remove: removable ? () => remove(index) : undefined,
    }),
    canAdd: rows.length < mostRows(course),
    add: () => update([...rows, { ...EMPTY }]),
  };
}
