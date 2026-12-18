import { Checkbox } from '@ab/web-kit';
import type { TeacherChecksProps } from './TeacherChecks.types';

/** One box per teacher who may open the book. */
export function TeacherChecks({ teachers, onToggle }: TeacherChecksProps) {
  return (
    <>
      {teachers.map((tc) => (
        <Checkbox
          key={tc.id}
          label={tc.label}
          checked={tc.checked}
          onCheckedChange={(on) => onToggle(tc.id, on)}
        />
      ))}
    </>
  );
}
