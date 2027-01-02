import { counted } from '@ab/core';
import { Link } from '@tanstack/react-router';
import { t } from '@ab/web-kit';
import { useLeaveLessonsLine } from './use-leave-lessons-line';

/** The way from the teachers to the lessons in a leave; there is no row for them in the menu. */
export function LeaveLessonsLine() {
  const { left } = useLeaveLessonsLine();
  if (left === 0) return null;
  return (
    <p
      role="note"
      className="mb-4 flex flex-wrap items-center gap-x-4 gap-y-1 rounded-md bg-act-soft px-4 py-2
        text-sm"
    >
      <span className="font-semibold">{counted(t.hr.standIn.web.needCount, left)}</span>
      <Link
        to="/admin/leave-lessons"
        className="inline-flex min-h-11 items-center font-semibold text-lapis underline
          underline-offset-4 sm:min-h-8"
      >
        {t.hr.standIn.web.openList}
      </Link>
    </p>
  );
}
