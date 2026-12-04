import { MessageFile } from '@/inbox/messages/components/MessageFile';
import { LinkedText } from '@/inbox/messages/text/LinkedText';
import { ResendAsk } from '@/inbox/messages/resend/ResendAsk';
import type { BubblePartProps } from '@/inbox/messages/components/MessageBubble/MessageBubble.types';
import { MediaLine } from '@/inbox/messages/components/MessageBubble/MediaLine';

/** The file or its line, a resend question and the caption, inside the template frame. */
export function BubbleMedia({ message: m, phone, touch, flags, onLongPress }: BubblePartProps) {
  return (
    <>
      {flags.file ? <MessageFile message={m} phone={phone} onLongPress={onLongPress} /> : null}
      {flags.media && !flags.file ? (
        <MediaLine label={flags.media} url={m.media_url} file={m.media_mime !== null} />
      ) : null}
      <ResendAsk message={m} phone={phone} />
      {flags.caption ? <LinkedText text={flags.caption} touch={touch} a11y /> : null}
    </>
  );
}
