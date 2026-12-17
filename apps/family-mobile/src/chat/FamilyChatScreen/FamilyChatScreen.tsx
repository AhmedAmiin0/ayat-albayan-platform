import { ChannelScreen, t } from '@ab/mobile-kit';
import { ChatLessonBar } from '@/chat/ChatLessonBar';
import { useFamilyChatScreen } from './use-family-chat-screen';

/**
 * Shown only while family_chat_enabled is on; the API refuses the rest (403 family_chat_off).
 * The lesson bar sits under the header without touching the kit's thread.
 */
export function FamilyChatScreen() {
  const { refs, media } = useFamilyChatScreen();
  return (
    <ChannelScreen
      refs={refs}
      title={t.studentChannel.portalTab}
      media={media}
      banner={<ChatLessonBar studentId={refs.studentId} />}
    />
  );
}
