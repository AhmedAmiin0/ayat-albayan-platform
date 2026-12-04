import { isChatViewMime, type MessageView, pdfCaptionIsName } from '@ab/shared';
import type { ViewStyle } from 'react-native';
import { stickerBubble } from '@/inbox/messages/hooks/bubble-side';
import { mediaLine } from '@/inbox/messages/hooks/message-text';
import type { BubbleViewer } from './MessageBubble.types';

const isOurs = (m: MessageView): boolean => m.direction === 'outbound';

/** R-MSG-05: retry and manual send stay the admin's. */
const isStuck = (m: MessageView, who: BubbleViewer): boolean =>
  who.admin && who.manages && isOurs(m) && (m.status === 'failed' || m.click_to_chat !== null);

/** A hand-off asks whether it was sent instead of showing a reason. */
const failedWithReason = (m: MessageView): boolean =>
  isOurs(m) && m.status === 'failed' && m.error_code !== 'handed_off';

export function bubbleFlags(m: MessageView, who: BubbleViewer) {
  const stuck = isStuck(m, who);
  return {
    ours: isOurs(m),
    stuck,
    why: failedWithReason(m),
    asking: stuck && m.error_code === 'handed_off',
    // A photo, PDF, voice note or video we can serve (W6): opened or played from the bubble.
    file: m.media_url === null && isChatViewMime(m.media_mime),
    // A PDF's caption that is only its name stays off: its card shows it.
    caption: pdfCaptionIsName(m) ? null : m.body,
    media: mediaLine(m),
  };
}

/** A template's buttons span the bubble (WhatsApp): never a sliver, rows clipped to its corners. */
export const bubbleBox = (m: MessageView, teacher: boolean): ViewStyle => ({
  ...(m.template?.buttons.length ? { minWidth: 240, overflow: 'hidden' as const } : {}),
  ...stickerBubble(m, teacher),
});
