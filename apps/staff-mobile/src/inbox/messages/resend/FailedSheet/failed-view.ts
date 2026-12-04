import { canRetryCode, canSendViaWhatsApp, type MessageView } from '@ab/shared';

/** 'sending' is the sender's claim, not a reason (an auth hold such as 190 is one). */
const hasReason = (m: MessageView): boolean => !!m.error_code && m.error_code !== 'sending';

/** A text stopped by the 24 h window offers send via WhatsApp instead of the wa.me hand-off. */
export function failedView(m: MessageView) {
  const failed = m.status === 'failed';
  const viaWhatsApp = canSendViaWhatsApp(m);
  return {
    why: failed || hasReason(m),
    retryable: failed && canRetryCode(m.error_code),
    viaWhatsApp,
    link: viaWhatsApp ? null : (m.click_to_chat ?? null),
  };
}
