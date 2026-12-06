import { currentServerNow } from '@ab/client-core';
import type { StudentRecordingFilters, StudentRecordingStatus } from '@ab/schedule';
import { addDays } from '@/calendar/lib/week';
import { monthRange } from '@/money/shared/months';

export const DATE_PRESETS = ['all', 'last7', 'last30', 'month'] as const;
export type DatePreset = (typeof DATE_PRESETS)[number];

/** A recording's state to filter by ('' = every state). */
export type StatusFilter = StudentRecordingStatus | '';

/**
 * The recordings filters: a date preset (no date picker, no new native module), a teacher and a
 * state ('' = all).
 */
export interface RecordingFilters {
  preset: DatePreset;
  teacherId: string;
  status: StatusFilter;
}

export const NO_FILTERS: RecordingFilters = { preset: 'all', teacherId: '', status: '' };

export const isFiltered = (f: RecordingFilters): boolean =>
  f.preset !== 'all' || f.teacherId !== '' || f.status !== '';

/** Today's UTC date (YYYY-MM-DD), recomputed on every call: the API reads from / to as UTC dates (dayBounds), like the web's date fields. */
export const utcToday = (now: Date = currentServerNow()): string => now.toISOString().slice(0, 10);

/** The lesson day range (UTC days, both ends included, as the API reads them) a preset stands for; `today` is YYYY-MM-DD. */
export function presetRange(preset: DatePreset, today: string): { from?: string; to?: string } {
  if (preset === 'last7') return { from: addDays(today, -6), to: today };
  if (preset === 'last30') return { from: addDays(today, -29), to: today };
  if (preset === 'month') return monthRange(today.slice(0, 7));
  return {};
}

/** GET /students/:id/recordings query: from / to / teacherId / status, only the ones set. */
export function recordingParams(f: RecordingFilters, today: string): StudentRecordingFilters {
  const range = presetRange(f.preset, today);
  return { ...range, teacherId: f.teacherId || undefined, status: f.status || undefined };
}
