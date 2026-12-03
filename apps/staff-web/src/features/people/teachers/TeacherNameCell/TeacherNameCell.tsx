import { Avatar, t, teacherLabel } from '@ab/web-kit';
import { openOnly } from './open-only';
import type { TeacherNameCellProps } from './TeacherNameCell.types';

export function TeacherNameCell({ teacher, onOpen }: TeacherNameCellProps) {
  return (
    <div className="flex items-center gap-2.5">
      <Avatar
        name={teacherLabel(teacher)}
        id={teacher.id}
        src={teacher.avatar_url}
        size="sm"
        decorative
      />
      <div className="grid min-w-0">
        <button
          type="button"
          className="cursor-pointer text-start font-semibold text-ink hover:underline max-sm:inline-flex max-sm:min-h-11 max-sm:items-center max-sm:text-base"
          onClick={openOnly(onOpen, teacher.id)}
        >
          {teacher.display_name_ar}
        </button>
        <span className="text-2xs text-ink-3">{t.teachers.genderLabel[teacher.gender]}</span>
      </div>
    </div>
  );
}
