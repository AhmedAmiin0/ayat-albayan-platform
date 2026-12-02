import type { Conflict } from '@ab/schedule';
import type { Clock } from '@ab/web-kit';

export interface ConflictLinesProps {
  conflicts: readonly Conflict[];
  studentNames?: Readonly<Record<string, string>> | undefined;
  clock: Clock & { tz: string };
  teacherTz?: string | undefined;
}
