import { t, type, useTheme, AppText, Button } from '@ab/mobile-kit';
import { errorLine } from '@/inbox/messages/hooks/message-text';
import { SheetAnswers } from '@/inbox/messages/resend/AppSendAnswers';
import { failedView } from '@/inbox/messages/resend/FailedSheet/failed-view';
import type { FailedActionsProps } from '@/inbox/messages/resend/FailedSheet/FailedSheet.types';

export function FailedActions({ message: m, ...on }: FailedActionsProps) {
  const { color } = useTheme();
  const { why, retryable, link, viaWhatsApp } = failedView(m);
  const note = {
    fontFamily: type.ui[400],
    fontSize: type.size.sm,
    lineHeight: type.lineHeight(type.size.sm),
    color: color.ink2,
  };
  return (
    <>
      {why ? <AppText style={note}>{errorLine(m)}</AppText> : null}
      {retryable ? (
        <Button variant="secondary" label={t.messages.retry} onPress={() => on.onRetry(m)} />
      ) : null}
      {link ? (
        <Button
          variant="secondary"
          label={t.messages.clickToChat}
          onPress={() => on.onByHand(m, link)}
        />
      ) : null}
      {viaWhatsApp ? (
        <Button
          variant="primary"
          label={t.messages.whatsappSend.action}
          onPress={() => on.onViaWhatsApp(m)}
        />
      ) : null}
      {viaWhatsApp ? <SheetAnswers message={m} onAnswer={() => on.onSentManually(m)} /> : null}
    </>
  );
}
