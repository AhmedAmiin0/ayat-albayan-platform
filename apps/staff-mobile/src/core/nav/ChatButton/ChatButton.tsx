import { Button } from '@ab/mobile-kit';
import type { ChatButtonProps } from './ChatButton.types';
import { useChatButton } from './use-chat-button';

/** A person's chat inside the app; an outside WhatsApp link, where kept, is the second choice. */
export function ChatButton({ label, accessibilityLabel, primary, ...input }: ChatButtonProps) {
  const chat = useChatButton(input);
  if (!chat.shown) return null;
  return (
    <Button
      variant={primary ? 'primary' : 'secondary'}
      label={label}
      accessibilityLabel={accessibilityLabel}
      onPress={chat.open}
    />
  );
}
