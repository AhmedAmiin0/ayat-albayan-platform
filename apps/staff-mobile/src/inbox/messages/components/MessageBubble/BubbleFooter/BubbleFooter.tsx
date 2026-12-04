import { BUBBLE_PAD as PAD } from '@ab/mobile-kit';
import { MessageActions } from '@/inbox/messages/components/MessageActions';
import { FailReason, MessageMeta } from '@/inbox/messages/components/MessageMeta';
import { ReplyNoteLine } from '@/inbox/messages/reply-actions';
import { TemplateButtons } from '@/inbox/messages/template/TemplateButtons';
import type { BubblePartProps } from '@/inbox/messages/components/MessageBubble/MessageBubble.types';

/** R-MSG-05: why a send failed is for everyone; retry and manual send stay the admin's. */
export function BubbleFooter(p: BubblePartProps) {
  const { message: m, flags } = p;
  return (
    <>
      <ReplyNoteLine message={m} />
      {/* A held hand-off's «!» too: its sheet reopens WhatsApp if the admin left unsent. */}
      <MessageMeta message={m} onTicksPress={p.onFailed} />
      {m.template ? (
        <TemplateButtons
          buttons={m.template.buttons}
          inset={{ x: PAD.x, bottom: flags.why || flags.asking ? 0 : PAD.bottom }}
          onLongPress={p.onLongPress}
        />
      ) : null}
      {flags.why ? <FailReason message={m} onPress={p.onFailed} /> : null}
      {flags.asking ? <MessageActions message={m} phone={p.phone} /> : null}
    </>
  );
}
