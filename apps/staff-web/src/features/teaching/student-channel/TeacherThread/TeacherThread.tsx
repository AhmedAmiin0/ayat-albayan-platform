import { ChannelLessonBar, ChannelThread, FormAlert } from '@ab/web-kit';
import type { TeacherThreadProps } from './TeacherThread.types';
import { useTeacherThread } from './use-teacher-thread';

/** One student's chat for the teacher (docs/72 Part 7 items 2–4), named by the student. */
export function TeacherThread(p: TeacherThreadProps) {
  const { refs, join, cards, error } = useTeacherThread(p);
  return (
    <ChannelThread
      refs={refs}
      tz={p.tz}
      named
      cards={cards}
      bar={
        <>
          <ChannelLessonBar refs={refs} tz={p.tz} onJoin={join} />
          {error && <FormAlert>{error}</FormAlert>}
        </>
      }
    />
  );
}
