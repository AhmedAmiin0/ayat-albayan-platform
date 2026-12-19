import { ChannelLessonBar, ChannelScreen, t } from '@ab/mobile-kit';
import { ChatRing } from '@/chat/ChatRing';
import { useFamilyChatScreen } from './use-family-chat-screen';

/**
 * Shown only while family_chat_enabled is on; the API refuses the rest (403 family_chat_off).
 * The kit's lesson bar sits under the header; the cards open meetings and files.
 */
export function FamilyChatScreen() {
  const { refs, media, tz, cards, join, error } = useFamilyChatScreen();
  return (
    <ChannelScreen
      refs={refs}
      title={t.studentChannel.portalTab}
      media={media}
      cards={cards}
      banner={
        <>
          <ChannelLessonBar refs={refs} tz={tz} onJoin={join} error={error} />
          <ChatRing studentId={refs.studentId} />
        </>
      }
    />
  );
}
