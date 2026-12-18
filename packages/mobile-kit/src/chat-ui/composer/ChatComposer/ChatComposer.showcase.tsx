import { useState } from 'react';
import { View } from 'react-native';
import { t } from '../../../lib/i18n/i18n';
import { space, useTheme } from '../../../theme';
import { AppText } from '../../../ui/primitives/AppText';
import { IconButton } from '../../../ui/primitives/IconButton';
import { EmojiIcon } from '../../icons/composer-icons';
import { RoundAction } from '../RoundAction';
import { ChatComposer } from './ChatComposer';

/**
 * Every state of the kit ChatComposer: empty, with a reply-window hint, two write modes, a
 * recording in the text row's place and an LTR composer. The theme picks light or dark; the
 * full-screen editor slides unless the system reduces motion. Buttons keep the 44pt target.
 */
export function ChatComposerShowcase() {
  const { color } = useTheme();
  const [text, setText] = useState('');
  const [note, setNote] = useState(false);
  const c = t.inbox.composer;
  const field = { value: text, onChangeText: setText, label: t.crm.inbox.composer.placeholder };
  const send = { onSend: () => setText(''), disabled: text.trim() === '' };
  const tools = (
    <IconButton label={c.emoji} onPress={() => setText(`${text}🌹`)}>
      <EmojiIcon color={color.ink3} />
    </IconButton>
  );
  const action = <RoundAction mode="send" disabled={send.disabled} onSend={send.onSend} />;
  const base = { text: field, tools, action, send, fullTitle: t.crm.inbox.composer.expand };
  const tabs = [
    { key: 'reply', label: c.modeText, selected: !note, onSelect: () => setNote(false) },
    { key: 'other', label: c.modeTemplate, selected: note, onSelect: () => setNote(true) },
  ];
  const hint = <AppText>{t.crm.inbox.window.chip.replace('{hours}', '21')}</AppText>;
  return (
    <View style={{ gap: space[4] }}>
      <ChatComposer {...base} />
      <ChatComposer {...base} hint={hint} tabs={tabs} />
      <ChatComposer {...base} replace={<AppText>{c.voice.started}</AppText>} />
      <View testID="composer-ltr" style={{ direction: 'ltr' }}>
        <ChatComposer {...base} />
      </View>
    </View>
  );
}
