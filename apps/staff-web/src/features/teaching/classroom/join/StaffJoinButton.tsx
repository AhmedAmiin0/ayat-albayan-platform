import type { LessonStatus } from '@ab/catalog';
import { isOpenLesson, joinWindow } from '@ab/schedule';
import { useMutation, useQueryClient } from '@tanstack/react-query';
import { useState } from 'react';
import {
  Button,
  FormAlert,
  t,
  useJoinWindow,
  classroomErrorText,
  useNow,
  joinHint,
  useClock,
} from '@ab/web-kit';
import { LESSONS_KEY } from '@/features/teaching/schedule';
import { EnterButton, type JoinableLesson } from './JoinButton';
import { openRoom } from '@/features/teaching/classroom/api/meetings-api';

interface Props {
  lesson: JoinableLesson & { status: LessonStatus };
  size?: 'md' | 'lg';
  /** The open join's fill (docs/48: secondary when the teacher's report leads). */
  variant?: 'primary' | 'secondary';
}

/** Once this page opened the room, the lesson shows it open before the list refetches. */
const withOpened = <L extends JoinableLesson>(lesson: L, openedAt: string | null): L =>
  openedAt ? { ...lesson, room_opened_at: openedAt } : lesson;

/**
 * One action at a time (docs/65 UX-8): before the window, «open the room now» with the opening time
 * (POST /lessons/:id/room/open opens it for everyone); from then on, the join.
 */
export function StaffJoinButton({ lesson, size = 'md', variant }: Props) {
  const now = useNow();
  const win = useJoinWindow();
  const cycle = useClock().cycle;
  const client = useQueryClient();
  const [openedAt, setOpenedAt] = useState<string | null>(null);
  const shown = withOpened(lesson, openedAt);
  const open = useMutation({
    mutationFn: openRoom,
    // The server's instant may lag this page's minute clock: open from whichever comes first.
    onSuccess: (r) => {
      setOpenedAt(new Date(Math.min(Date.parse(r.room_opened_at), now.getTime())).toISOString());
      void client.invalidateQueries({ queryKey: LESSONS_KEY });
    },
  });
  if (!isOpenLesson(lesson.status)) return null;
  const early = joinWindow(shown, now, win).state === 'early';
  return (
    <div className="grid gap-1.5">
      {early ? (
        <div className="grid gap-1">
          <Button
            type="button"
            variant="secondary"
            size={size}
            disabled={open.isPending}
            onClick={() => open.mutate(lesson.id)}
          >
            {open.isPending ? t.classroom.opening : t.classroom.openNow}
          </Button>
          <p className="text-xs text-ink-3">{joinHint(shown, now, { win, cycle }).hint}</p>
        </div>
      ) : (
        <EnterButton
          lesson={shown}
          size={size}
          now={now}
          variant={variant}
          className="justify-items-stretch"
        />
      )}
      {open.isSuccess && !early && (
        <p role="status" className="text-xs text-ink-2">
          {t.classroom.openedHint}
        </p>
      )}
      {open.isError && <FormAlert>{classroomErrorText(open.error)}</FormAlert>}
    </div>
  );
}
