import { Avatar, teacherLabel } from '@ab/web-kit';
import { AwayNote } from '@/features/teaching/schedule/grid/AwayNote';
import { LessonChipList } from '@/features/teaching/schedule/lesson/LessonChip';
import type { AgendaEntryProps } from './AgendaEntry.types';

/** One teacher on one day: photo (or initials) and name, a leave, then their chips. */
export function AgendaEntry({ row, lessons, away, named, onOpen }: AgendaEntryProps) {
  return (
    <div className="grid gap-1 border-b border-rule py-2">
      {named && (
        <p className="flex items-center gap-2 text-xs font-semibold text-ink-2">
          <Avatar name={row.name} id={row.id} src={row.photo} size="sm" decorative />
          <span>{row.teacher ? teacherLabel(row.teacher) : row.name}</span>
        </p>
      )}
      {away.map(({ off, daysOf }) => (
        <p key={off.id} className="border-s-2 border-danger ps-1.5 text-xs text-ink-2">
          <AwayNote off={off} daysOf={daysOf} />
        </p>
      ))}
      {lessons.length > 0 && <LessonChipList lessons={lessons} onOpen={onOpen} />}
    </div>
  );
}
