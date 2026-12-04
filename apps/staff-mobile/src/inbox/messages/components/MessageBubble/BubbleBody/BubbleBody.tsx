import { t, AppText } from '@ab/mobile-kit';
import { templateLine } from '@/inbox/messages/hooks/message-text';
import { QuoteBlock } from '@/inbox/messages/components/QuoteBlock';
import { HiddenBody } from '@/inbox/messages/components/hide/HiddenBody';
import { TappedLabel } from '@/inbox/messages/template/TappedLabel';
import { TemplateFrame } from '@/inbox/messages/template/TemplateFrame';
import type { BubblePartProps } from '@/inbox/messages/components/MessageBubble/MessageBubble.types';
import { BubbleFooter } from '@/inbox/messages/components/MessageBubble/BubbleFooter';
import { BubbleMedia } from '@/inbox/messages/components/MessageBubble/BubbleMedia';

/** The screen reader's way to the menu sits on the text; a file-only bubble keeps its buttons. */
export function BubbleBody(p: BubblePartProps) {
  const { message: m, small } = p;
  if (m.hidden) return <HiddenBody message={m} />;
  return (
    <>
      {m.forwarded ? <AppText style={small}>{t.inbox.forward.forwarded}</AppText> : null}
      {m.reply_to ? <QuoteBlock quote={m.reply_to} phone={p.phone} onJump={p.onJump} /> : null}
      {m.template_key ? (
        <AppText style={small} {...(p.flags.caption ? {} : p.touch.a11y)}>
          {templateLine(m.template_key)}
        </AppText>
      ) : null}
      <TappedLabel message={m} />
      <TemplateFrame block={m.template} hasMedia={m.media_mime !== null || m.media_url !== null}>
        <BubbleMedia {...p} />
      </TemplateFrame>
      <BubbleFooter {...p} />
    </>
  );
}
