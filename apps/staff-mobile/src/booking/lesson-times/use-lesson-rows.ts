import { patchRow, picksFromRows, rowsFromPicks, type LessonRow } from '@ab/client-core';
import { useState } from 'react';
import type { SlotMulti } from '@/booking/trial/components/SlotStep';

interface LessonRows {
  rows: LessonRow[];
  change: (index: number, patch: Partial<LessonRow>) => void;
  add: () => void;
  remove: (index: number) => void;
}

const EMPTY: LessonRow = { date: '', time: '' };

/**
 * The step's rows (one date + one time per day) and the picks they make: every edit hands the
 * wizard the filled rows' instants (picksFromRows). `start` rows to begin with (a course: its
 * days a week), then added or removed as rowsView allows.
 */
export function useLessonRows(multi: SlotMulti, tz: string, start: number): LessonRows {
  const [rows, setRows] = useState(() => rowsFromPicks(multi.picks, tz, start));
  const set = (next: LessonRow[]) => {
    setRows(next);
    multi.onChange(picksFromRows(next, tz));
  };
  return {
    rows,
    change: (index, patch) => set(patchRow(rows, index, patch)),
    add: () => set([...rows, { ...EMPTY }]),
    remove: (index) => set(rows.filter((_, i) => i !== index)),
  };
}
