import { NuqtaGlyph, t } from '@ab/web-kit';
import {
  conflictText,
  namePrefix,
  SHOWN_CONFLICTS,
} from '@/features/teaching/schedule/reschedule/conflict-text';
import type { ConflictLinesProps } from './ConflictLines.types';

/** The first few clashes, then how many more there are. */
export function ConflictLines({
  conflicts,
  studentNames = {},
  clock,
  teacherTz,
}: ConflictLinesProps) {
  const more = conflicts.length - SHOWN_CONFLICTS;
  return (
    <>
      <ul className="grid gap-1.5 text-sm">
        {conflicts.slice(0, SHOWN_CONFLICTS).map((c, i) => (
          <li key={`${c.kind}-${c.startsAt}-${i}`} className="flex items-start gap-2">
            <NuqtaGlyph shape="hollow" className="mt-1.5 text-danger" />
            <span>{namePrefix(studentNames, c.studentId) + conflictText(c, clock, teacherTz)}</span>
          </li>
        ))}
      </ul>
      {more > 0 && (
        <p className="text-xs text-ink-2">{t.booking.conflictMore.replace('{n}', String(more))}</p>
      )}
    </>
  );
}
