import type { StaffFile } from '@ab/shared';
import { t } from '@ab/web-kit';
import { dayText } from '@/features/people/staff/records/day-text';

/** The last day and the reason; null while the person works. */
export function endedText({ ended_on, end_kind }: StaffFile): string | null {
  if (ended_on === null) return null;
  const day = t.hr.file.ending.ended.replace('{day}', dayText(ended_on));
  return end_kind === null ? day : `${day} · ${t.hr.staff.endKinds[end_kind]}`;
}
