import { ChannelLessonBar, ChannelScreen, PhotoViewer, RunningMeetingBar, t } from '@ab/mobile-kit';
import { ChatRing } from '@/chat/ChatRing';
import { useFamilyChatScreen } from './use-family-chat-screen';

/**
 * Shown only while family_chat_enabled is on; the API refuses the rest (403 family_chat_off).
 * The kit's meeting and lesson bars sit under the header; the cards open meetings and files (a
 * picture in the app's viewer).
 */
export function FamilyChatScreen() {
  const { refs, media, tz, cards, join, busy, error, picture, close, joinMeeting, meetingError } =
    useFamilyChatScreen();
  return (
    <ChannelScreen
      refs={refs}
      title={t.studentChannel.portalTab}
      media={media}
      cards={cards}
      banner={
        <>
          <ChannelLessonBar refs={refs} tz={tz} onJoin={join} busy={busy} error={error} />
          <RunningMeetingBar
            studentId={refs.studentId}
            tz={tz}
            onJoin={joinMeeting}
            error={meetingError}
          />
          <ChatRing studentId={refs.studentId} />
          {picture ? <PhotoViewer uri={picture.uri} label={picture.label} onClose={close} /> : null}
        </>
      }
    />
  );
}
