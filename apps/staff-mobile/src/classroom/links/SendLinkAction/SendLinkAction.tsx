import { View } from 'react-native';
import { t, Button, ErrorLine } from '@ab/mobile-kit';
import { Note } from '@/core/ui/feedback/Note';
import { InlineConfirm } from '@/core/ui/feedback/InlineConfirm';
import type { SendLinkActionProps } from './SendLinkAction.types';
import { useSendLinkAction } from './use-send-link-action';

/** It messages the guardian, so a press asks first; a double tap must not reach a family twice. */
export function SendLinkAction(props: SendLinkActionProps) {
  const s = useSendLinkAction(props);
  return (
    <View style={{ gap: 6 }}>
      {s.asking ? (
        <InlineConfirm
          message={s.confirmMessage}
          confirmLabel={s.pending ? t.classroom.sendingLink : t.mobileClassroom.sendConfirmAction}
          busy={s.pending}
          onConfirm={s.confirm}
          onCancel={s.cancel}
        />
      ) : (
        <Button variant="secondary" label={s.label} disabled={s.sentOnce} onPress={s.ask} />
      )}
      {s.done ? <Note>{s.done}</Note> : null}
      {s.failed ? <ErrorLine message={t.mobileClassroom.sendFailed} /> : null}
      {s.error ? <ErrorLine message={s.error} /> : null}
    </View>
  );
}
