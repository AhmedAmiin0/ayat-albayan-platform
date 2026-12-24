import { ChatLink } from '@/features/messaging/chat-link';
import type { LessonChatProps } from './LessonChat.types';
import { useLessonChat } from './use-lesson-chat';

/** One click from the lesson drawer to the family's or the teacher's chat in the platform. */
export function LessonChat(props: LessonChatProps) {
  const chat = useLessonChat(props);
  return <ChatLink variant="text" phone={chat.phone} label={chat.label} text={chat.text} />;
}
