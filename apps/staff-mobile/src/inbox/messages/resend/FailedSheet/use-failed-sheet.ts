import type { MessageView } from '@ab/shared';
import { Linking } from 'react-native';
import { ApiError, t } from '@ab/mobile-kit';
import { useMessageAction } from '@/inbox/thread/hooks/use-message-action';
import { useWhatsAppSend } from '@/inbox/messages/resend/use-whatsapp-send';
import type { FailedSheetProps } from './FailedSheet.types';

/** The sender claimed the row (409 not_manual): it is going out, never send it by hand too. */
const claimed = (e: unknown) =>
  e instanceof ApiError && (e.body as { code?: unknown } | null)?.code === 'not_manual';

/** R-MSG-03/05: the server holds the row before WhatsApp opens so it is never sent twice. */
export function useFailedSheet({ phone, onClose, onError }: Omit<FailedSheetProps, 'message'>) {
  const retry = useMessageAction(phone, 'retry');
  const handOff = useMessageAction(phone, 'hand-off');
  const sentManually = useMessageAction(phone, 'sent-manually');
  const sendViaWhatsApp = useWhatsAppSend(phone);
  const fail = (e: unknown) => onError(claimed(e) ? t.messages.alreadySending : t.common.error);
  /** The sheet closes; the action runs from these hooks (always mounted): errors still show. */
  const closeThen = (action: typeof retry, row: MessageView) => {
    onClose();
    action.mutate(row.id, { onError: fail });
  };
  const onByHand = (row: MessageView, url: string) => {
    onClose();
    if (row.error_code === 'handed_off') return void Linking.openURL(url); // already held
    handOff.mutate(row.id, { onSuccess: () => void Linking.openURL(url), onError: fail });
  };
  const onViaWhatsApp = (row: MessageView) => {
    onClose();
    sendViaWhatsApp(row, { onError });
  };
  return {
    onRetry: (row: MessageView) => closeThen(retry, row),
    onByHand,
    onViaWhatsApp,
    onSentManually: (row: MessageView) => closeThen(sentManually, row),
  };
}
