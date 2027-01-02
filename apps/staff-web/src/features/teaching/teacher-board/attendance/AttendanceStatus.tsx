import { shownStatus } from '@ab/client-core';
import type { AttendanceKind, AttendanceTableRow } from '@ab/shared';
import { StatusChip, useLessonStatusText } from '@ab/web-kit';
import { attendanceChip } from '@/features/teaching/teacher-board/cells/attendance-style';

/** The student's own day (not a cancelled or moved lesson, which read by their status). */
const ownDay = (kind: AttendanceKind | null): kind is Exclude<AttendanceKind, 'cancelled'> =>
  kind !== null && kind !== 'cancelled';

type StatusRow = Pick<AttendanceTableRow, 'kind' | 'status' | 'given_to_stand_in'>;

export function AttendanceStatus({ row }: { row: StatusRow }) {
  const status = useLessonStatusText();
  const chip = ownDay(row.kind) ? attendanceChip(row.kind) : status.chip(shownStatus(row));
  return <StatusChip size="sm" {...chip} />;
}
