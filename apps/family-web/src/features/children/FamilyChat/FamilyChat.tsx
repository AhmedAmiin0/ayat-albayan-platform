import { ChannelLessonBar, ChannelThread, RunningMeetingBar } from '@ab/web-kit';
import { RoomOverlay } from '@ab/web-kit/room';
import type { Props } from './FamilyChat.types';
import { useFamilyChat } from './use-family-chat';

/** A child's chat, its meeting and lesson bars pinned on top; a joined meeting covers it. */
export function FamilyChat({ student }: Props) {
  const v = useFamilyChat({ student });
  return (
    <>
      <ChannelThread
        refs={v.refs}
        tz={student.tz}
        cards={v.cards}
        bar={
          <ChannelLessonBar
            refs={v.refs}
            tz={student.tz}
            onJoin={v.join}
            busy={v.busy}
            error={v.error}
          >
            {!v.room && (
              <RunningMeetingBar
                studentId={student.id}
                tz={student.tz}
                onJoin={v.joinMeeting}
                busy={v.joiningMeeting}
                error={v.meetingError}
                attempt={v.attempt}
              />
            )}
          </ChannelLessonBar>
        }
      />
      {v.room && <RoomOverlay join={v.room} onRejoin={v.leave} presses={v.presses} />}
    </>
  );
}
