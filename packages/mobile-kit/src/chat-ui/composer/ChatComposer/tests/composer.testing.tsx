import { useState } from 'react';
import { Text } from 'react-native';
import { t } from '../../../../lib/i18n/i18n';
import { ChatComposer } from '../ChatComposer';
import type { ChatComposerProps } from '../ChatComposer.types';

export const label = t.inbox.composer.placeholder;

/** The composer with its own text state, the way a chat screen holds it. */
export function Harness(p: Partial<ChatComposerProps> & { onSend?: (text: string) => void }) {
  const [text, setText] = useState('');
  const send = () => {
    p.onSend?.(text);
    setText('');
  };
  return (
    <ChatComposer
      text={{ value: text, onChangeText: setText, label }}
      tools={<Text>tools</Text>}
      action={<Text onPress={send}>send</Text>}
      send={{ onSend: send, disabled: text.trim() === '' }}
      fullTitle="رد على أم يوسف"
      {...p}
    />
  );
}
