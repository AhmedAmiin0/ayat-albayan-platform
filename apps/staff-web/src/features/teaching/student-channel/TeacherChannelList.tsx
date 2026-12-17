import type { TeacherChannelRow, TeacherRunningLesson } from '@ab/shared';
import { t, cn, LivePill } from '@ab/web-kit';

interface Props {
  rows: TeacherChannelRow[];
  selected: string | null;
  onPick: (studentId: string) => void;
  /** Her running lessons by student: their rows carry the live pill. */
  live: ReadonlyMap<string, TeacherRunningLesson>;
}

/** Shows a deleted note once deleted for everyone. */
const previewOf = (r: TeacherChannelRow): string => {
  if (!r.last_message) return t.studentChannel.noMessageYet;
  return r.last_message.deleted ? t.studentChannel.actions.deleted : r.last_message.body;
};

/** One row per current student, newest activity first, with my unread count. */
export function TeacherChannelList({ rows, selected, onPick, live }: Props) {
  return (
    <ul className="grid gap-1" aria-label={t.studentChannel.students}>
      {rows.map((r) => (
        <li key={r.student_id}>
          <button
            type="button"
            aria-current={r.student_id === selected || undefined}
            onClick={() => onPick(r.student_id)}
            className={cn(
              'grid min-h-11 w-full gap-0.5 rounded-md px-3 py-2 text-start hover:bg-sunk',
              r.student_id === selected && 'bg-accent',
            )}
          >
            <span className="flex items-center justify-between gap-2">
              <span className="flex min-w-0 items-center gap-2">
                <span className="font-semibold">{r.student_name}</span>
                {live.has(r.student_id) && <LivePill />}
              </span>
              {r.unread > 0 && (
                <span className="rounded-full bg-primary px-2 text-2xs font-semibold text-primary-foreground tabular-nums">
                  {t.studentChannel.unread.replace('{n}', String(r.unread))}
                </span>
              )}
            </span>
            <span
              className={cn('truncate text-xs text-ink-3', r.last_message?.deleted && 'italic')}
              dir="auto"
            >
              {previewOf(r)}
            </span>
          </button>
        </li>
      ))}
    </ul>
  );
}
