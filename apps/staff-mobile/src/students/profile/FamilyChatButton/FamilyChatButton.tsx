import { Button } from '@ab/mobile-kit';
import type { FamilyChatButtonProps } from './FamilyChatButton.types';
import { useFamilyChatButton } from './use-family-chat-button';

/** The family's chat inside the app, one tap from the top of the student file. */
export function FamilyChatButton({ phone }: FamilyChatButtonProps) {
  const chat = useFamilyChatButton(phone);
  if (!chat.shown) return null;
  return <Button variant="secondary" label={chat.label} onPress={chat.open} />;
}
