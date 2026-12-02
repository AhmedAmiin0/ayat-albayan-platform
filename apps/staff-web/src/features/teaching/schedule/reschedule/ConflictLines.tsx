import type { Conflict } from '@ab/schedule';
import { NuqtaGlyph, t, type Clock } from '@ab/web-kit';
import { conflictText } from './conflict-text';

const SHOWN = 5;

/** «Name: » before a student's clash, when the caller knows the student's name. */
const namePrefix = (names: Readonly<Record<string, string>>, id: string | undefined): string => {
  const name = id === undefined ? undefined : names[id];
  return name ? `${name}: ` : '';
};

interface ConflictLinesProps {
  conflicts: readonly Conflict[];
  studentNames?: Readonly<Record<string, string>> | undefined;
  clock: Clock & { tz: string };
  teacherTz?: string | undefined;
}

/** The first few clashes, then how many more there are. */
export function ConflictLines({
  conflicts,
  studentNames = {},
  clock,
  teacherTz,
}: ConflictLinesProps) {
  const more = conflicts.length - SHOWN;
  return (
    <>
      <ul className="grid gap-1.5 text-sm">
        {conflicts.slice(0, SHOWN).map((c, i) => (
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
