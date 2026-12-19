import { counted } from '@ab/core';
import type { MessageView } from '@ab/shared';
import { Modal } from 'react-native';
import { t, Button, Screen, ScreenHeader } from '@ab/mobile-kit';
import { ForwardPicker } from './ForwardPicker';

interface ForwardSheetProps {
  /** The messages to forward (one from the menu, several picked); null hides the sheet. */
  messages: readonly MessageView[] | null;
  /** The open chat: never offered as a target. */
  phone: string;
  onClose: () => void;
}

const titleOf = (count: number): string =>
  count > 1 ? counted(t.inbox.forward.titleMany, count) : t.inbox.forward.title;

/** The picker mounts per forward so each one starts clean. */
export function ForwardSheet({ messages, phone, onClose }: ForwardSheetProps) {
  return (
    <Modal
      visible={messages !== null}
      animationType="slide"
      presentationStyle="pageSheet"
      onRequestClose={onClose}
    >
      <Screen sheet>
        <ScreenHeader
          size="h2"
          title={titleOf(messages?.length ?? 1)}
          trailing={<Button variant="ghost" label={t.inbox.forward.close} onPress={onClose} />}
        />
        {messages ? <ForwardPicker messages={messages} from={phone} onDone={onClose} /> : null}
      </Screen>
    </Modal>
  );
}
