import { ChannelLessonBar, ChannelScreen } from '@ab/mobile-kit';
import { useTeacherChannelScreen } from './use-teacher-channel-screen';

/** One student's chat for the teacher (docs/72 Part 7 items 2–4), under its lesson bar. */
export function TeacherChannelScreen() {
  const v = useTeacherChannelScreen();
  return (
    <ChannelScreen
      refs={v.refs}
      media={v.media}
      cards={v.cards}
      banner={
        <ChannelLessonBar
          refs={v.refs}
          tz={v.tz}
          onJoin={v.room.join}
          busy={v.room.busy}
          error={v.error}
        />
      }
    />
  );
}
