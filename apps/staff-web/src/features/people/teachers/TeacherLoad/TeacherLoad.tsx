import { Bar, t } from '@ab/web-kit';
import { StudentCountLink } from '@/features/people/teachers/detail/StudentCountLink';
import type { TeacherLoadProps } from './TeacherLoad.types';

/** Subscribed plus trial against the maximum, so free places read without subtracting. */
export function TeacherLoad({ teacher }: TeacherLoadProps) {
  const max = teacher.max_students;
  const used = teacher.active_count + teacher.trial_count;
  return (
    <div className="grid min-w-40 gap-1">
      {max ? <Bar value={used} max={max} /> : null}
      <span className="flex flex-wrap items-center gap-x-1.5 text-xs text-ink-2">
        <StudentCountLink teacher={teacher} kind="active" />
        <span aria-hidden="true">·</span>
        <StudentCountLink teacher={teacher} kind="trial" />
        <span>{max ? t.teachers.loadOf.replace('{max}', String(max)) : t.teachers.noMax}</span>
      </span>
    </div>
  );
}
