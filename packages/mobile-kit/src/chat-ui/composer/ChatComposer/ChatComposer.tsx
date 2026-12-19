import { View } from 'react-native';
import { t } from '../../../lib/i18n/i18n';
import { shape, space, useTheme } from '../../../theme';
import { GrowingField } from '../../../ui/form/Field';
import { IconButton } from '../../../ui/primitives/IconButton';
import { ExpandIcon } from '../../icons/composer-icons';
import { grow, headRow, hintSlot, toolsRow } from './chat-composer.style';
import type { ChatComposerProps } from './ChatComposer.types';
import { ComposerTabs } from './ComposerTabs';
import { FullScreenEditor } from './FullScreenEditor';
import { useChatComposer } from './use-chat-composer';

/**
 * The chat's typing area: a head row (the write modes, a hint, the full-screen button), the text
 * box full width on its own row, growing with the text, and the tools row under it ending with
 * the round button. Presentational: the caller fills the tools, the action and the text.
 */
export function ChatComposer(props: ChatComposerProps) {
  const { color } = useTheme();
  const c = useChatComposer(props);
  return (
    <View testID="chat-composer" style={{ gap: space[1] }}>
      {props.above}
      <View testID="composer-head" style={headRow}>
        <ComposerTabs tabs={props.tabs} />
        <View style={hintSlot}>{props.hint}</View>
        <IconButton label={t.crm.inbox.composer.expand} onPress={c.openFull}>
          <ExpandIcon color={color.ink2} size={shape.icon.md} />
        </IconButton>
      </View>
      <View testID="composer-box" style={c.box}>
        {props.replace ?? <GrowingField {...props.text} maxHeight={c.maxHeight} />}
        <View testID="composer-tools" style={toolsRow}>
          {props.tools}
          <View style={grow} />
          {props.action}
        </View>
      </View>
      <FullScreenEditor
        visible={c.full}
        title={props.fullTitle}
        text={props.text}
        send={c.fullSend}
        onClose={c.closeFull}
      />
    </View>
  );
}
