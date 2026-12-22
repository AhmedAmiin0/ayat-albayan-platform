import { AppText } from '@ab/mobile-kit';
import type { WindowHintProps } from '@/inbox/composer/ComposerBox/ComposerBox.types';
import { useReplyFromNote } from './use-reply-from-note';

/** Over the box: the reply leaves from the notifications number, not from the usual one. */
export function ReplyFromNote(props: WindowHintProps) {
  const note = useReplyFromNote(props);
  if (!note.shown) return null;
  return <AppText style={note.style}>{note.text}</AppText>;
}
