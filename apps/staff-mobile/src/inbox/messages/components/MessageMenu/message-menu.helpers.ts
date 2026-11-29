import type { MessageView } from '@ab/shared';
import { Platform } from 'react-native';
import { t } from '@ab/mobile-kit';
import type { ChatActions } from '@/inbox/thread/hooks/chat-actions';
import { copyText, downloadFile, downloadProblem } from '@/inbox/messages/copy-download/chat-tools';
import type { MenuHandlers, MessageMenuProps } from './MessageMenu.types';

/** iOS presents one modal at a time: the next sheet waits for this menu to finish closing. */
const AFTER_MENU_MS = Platform.OS === 'ios' ? 350 : 0;

interface HandlerInput {
  m: MessageView;
  actions: ChatActions;
  props: Pick<MessageMenuProps, 'phone' | 'onClose' | 'onMoreEmoji'>;
}

export function menuHandlers({ m, actions, props }: HandlerInput): MenuHandlers {
  const { onClose } = props;
  const later = (run: () => void) => {
    onClose();
    setTimeout(run, AFTER_MENU_MS);
  };
  const copy = { title: t.inbox.copy.label, text: m.body ?? '' };
  return {
    reply: () => {
      actions.setReply(m);
      onClose();
    },
    copy: () => later(() => copyText(copy, actions.showCopy)),
    forward: () => later(() => actions.openForward(m)),
    download: () => {
      onClose();
      downloadFile({ phone: props.phone, messageId: m.id }).catch((e: unknown) =>
        actions.say({ text: downloadProblem(e) }),
      );
    },
    react: (emoji) => {
      onClose();
      actions.react(m, emoji);
    },
    more: () => later(() => props.onMoreEmoji(m)),
  };
}
