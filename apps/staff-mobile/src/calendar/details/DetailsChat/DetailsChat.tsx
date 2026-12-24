import { ChatButton } from '@/core/nav/ChatButton';
import type { DetailsChatProps } from './DetailsChat.types';
import { useDetailsChat } from './use-details-chat';

/** One tap from the lesson sheet to the family's or the teacher's chat inside the app. */
export function DetailsChat(props: DetailsChatProps) {
  const chat = useDetailsChat(props);
  return (
    <ChatButton
      phone={chat.phone}
      label={chat.label}
      accessibilityLabel={chat.accessibilityLabel}
      onLeave={props.onLeave}
    />
  );
}
