import { Modal, View } from 'react-native';
import { t } from '../../../../lib/i18n/i18n';
import { GrowingField } from '../../../../ui/form/Field';
import { Screen } from '../../../../ui/layout/Screen';
import { AppText } from '../../../../ui/primitives/AppText';
import { IconButton } from '../../../../ui/primitives/IconButton';
import { CollapseIcon } from '../../../icons/composer-icons';
import { RoundAction } from '../../RoundAction';
import type { FullScreenEditorProps } from '../ChatComposer.types';
import { useFullScreenEditor } from './use-full-screen-editor';

/**
 * The full-screen editor: the composer's text in the same field, larger and as tall as the screen;
 * minimising brings it back to the box unchanged, sending sends it and closes.
 */
export function FullScreenEditor(props: FullScreenEditorProps) {
  const e = useFullScreenEditor();
  return (
    <Modal
      visible={props.visible}
      animationType={e.animation}
      presentationStyle="fullScreen"
      onRequestClose={props.onClose}
    >
      <Screen sheet>
        <View testID="full-editor" accessibilityLabel={t.crm.inbox.composer.expand} style={e.page}>
          <View style={e.head}>
            <IconButton label={t.crm.inbox.composer.collapse} onPress={props.onClose}>
              <CollapseIcon color={e.color.ink} />
            </IconButton>
            <AppText style={e.title}>{props.title}</AppText>
          </View>
          <View style={e.body}>
            <GrowingField {...props.text} size="lg" autoFocus maxHeight={e.maxHeight} />
          </View>
          <View style={e.foot}>
            <RoundAction mode="send" disabled={props.send.disabled} onSend={props.send.onSend} />
          </View>
        </View>
      </Screen>
    </Modal>
  );
}
