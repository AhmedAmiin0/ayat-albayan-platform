import { ChannelLessonBar, ChannelScreen, PhotoViewer, RunningMeetingBar, t } from '@ab/mobile-kit';
import { ChatRing } from '@/chat/ChatRing';
import { useFamilyChatScreen } from './use-family-chat-screen';

/**
 * Shown only while family_chat_enabled is on; the API refuses the rest (403 family_chat_off).
 * The kit's meeting and lesson bars sit under the header; the cards open meetings and files (a
 * picture in the app's viewer).
 */
export function FamilyChatScreen() {
  const v = useFamilyChatScreen();
  return (
    <ChannelScreen
      refs={v.refs}
      title={t.studentChannel.portalTab}
      media={v.media}
      cards={v.cards}
      banner={
        <>
          <ChannelLessonBar refs={v.refs} tz={v.tz} onJoin={v.join} busy={v.busy} error={v.error} />
          <RunningMeetingBar
            studentId={v.refs.studentId}
            tz={v.meetingTz}
            onJoin={v.joinMeeting}
            error={v.meetingError}
          />
          <ChatRing studentId={v.refs.studentId} />
          {v.picture ? (
            <PhotoViewer uri={v.picture.uri} label={v.picture.label} onClose={v.close} />
          ) : null}
        </>
      }
    />
  );
}
