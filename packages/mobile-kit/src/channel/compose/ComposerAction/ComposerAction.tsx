import { Pressable } from 'react-native';
import { RoundAction } from '../../../chat-ui/composer/RoundAction';
import { t } from '../../../lib/i18n/i18n';
import type { ComposerActionProps } from './ComposerAction.types';
import { SIZE } from './composer-action.helpers';

/** Sending while recording stops the recording and sends it. */
export function ComposerAction({ box, voice }: ComposerActionProps) {
  if (!box.hasText && voice.available && !voice.on) {
    return (
      <Pressable
        accessibilityRole="button"
        accessibilityLabel={t.studentChannel.media.record}
        onPress={voice.start}
      >
        <RoundAction mode="mic" size={SIZE} />
      </Pressable>
    );
  }
  return (
    <RoundAction
      mode="send"
      size={SIZE}
      disabled={!voice.on && !box.canSend}
      onSend={voice.on ? voice.stop : box.submit}
    />
  );
}
