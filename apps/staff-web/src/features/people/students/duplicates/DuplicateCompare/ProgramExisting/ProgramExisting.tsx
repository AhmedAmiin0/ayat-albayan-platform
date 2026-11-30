import { t } from '@ab/web-kit';
import { SUB_CLASS } from '@/features/people/students/duplicates/DuplicateCompare/sub-class';
import type { ProgramExistingProps } from './ProgramExisting.types';

export function ProgramExisting({ profile, teacher }: ProgramExistingProps) {
  if (!profile) return null;
  return (
    <>
      <span>{t.enums.program[profile.program]}</span>
      {teacher && (
        <small className={SUB_CLASS}>{t.students.withTeacher.replace('{teacher}', teacher)}</small>
      )}
    </>
  );
}
