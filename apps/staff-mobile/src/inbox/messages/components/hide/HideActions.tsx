import type { MessageView } from '@ab/shared';
import { useState } from 'react';
import { HoldMenuItem, space, t } from '@ab/mobile-kit';
import { View } from 'react-native';
import { InlineConfirm } from '@/core/ui/feedback/InlineConfirm';
import type { BubbleOffers } from '@/inbox/messages/hooks/bubble-offers';
import { useChatActions } from '@/inbox/thread/hooks/chat-actions';
import { Note } from '@/more';
import { ShowIcon, TrashIcon } from '@/inbox/shared/chat-icons';
import { CorrectAction } from '@/inbox/messages/components/correction/CorrectAction';
import { useHideMessage } from './use-hide-message';

interface HideActionsProps {
  message: MessageView;
  offers: BubbleOffers;
  phone: string;
  onClose: () => void;
}

/** Hiding keeps the message on the customer's phone, and the confirm says so. */
export function HideActions({ message: m, offers, phone, onClose }: HideActionsProps) {
  const [asking, setAsking] = useState(false);
  const hide = useHideMessage(phone);
  const { say } = useChatActions();
  const run = (hidden: boolean) =>
    hide.mutate(
      { id: m.id, hide: hidden },
      { onSuccess: onClose, onError: () => say({ text: t.inbox.hide.failed }) },
    );
  return (
    <>
      {offers.correct ? <CorrectAction message={m} onClose={onClose} /> : null}
      {offers.noEdit ? (
        <View style={{ paddingHorizontal: space[4], paddingBottom: space[2] }}>
          <Note>{t.inbox.hide.noEdit}</Note>
        </View>
      ) : null}
      {offers.hide && !asking ? (
        <HoldMenuItem
          label={t.inbox.hide.action}
          icon={TrashIcon}
          tone="danger"
          onPress={() => setAsking(true)}
        />
      ) : null}
      {offers.hide && asking ? (
        <View style={{ padding: space[2] }}>
          <InlineConfirm
            message={`${t.inbox.hide.title} ${t.inbox.hide.body}`}
            confirmLabel={t.inbox.hide.confirm}
            tone="danger"
            busy={hide.isPending}
            onConfirm={() => run(true)}
            onCancel={() => setAsking(false)}
          />
        </View>
      ) : null}
      {offers.unhide ? (
        <HoldMenuItem
          label={t.inbox.hide.unhide}
          icon={ShowIcon}
          busy={hide.isPending}
          onPress={() => run(false)}
        />
      ) : null}
    </>
  );
}
