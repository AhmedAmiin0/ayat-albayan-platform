import { View } from 'react-native';
import { t } from '../../../../lib/i18n/i18n';
import { AppText, Button, IconButton, MicOffIcon } from '../../../../ui';
import { shape, space, type, useTheme } from '../../../../theme';
import { CloseIcon } from '../../room-icons';
import type { MicNoticeProps } from './MicNotice.types';
import { useMicNotice } from './use-mic-notice';

/** No one hears this person: why, and the one tap that helps. */
export function MicNotice(props: MicNoticeProps) {
  const { color } = useTheme();
  const { message, label, fix } = useMicNotice(props);
  return (
    <View
      testID={`room-mic-${props.off.problem}`}
      style={{
        gap: space[2],
        padding: space[3],
        borderRadius: shape.radius.lg,
        backgroundColor: color.badSoft,
      }}
    >
      <View style={{ flexDirection: 'row', alignItems: 'center', gap: space[2] }}>
        <MicOffIcon color={color.ink} size={20} />
        <AppText
          // A new line each time it is to be read: TalkBack passes over words that did not change.
          key={props.off.said}
          accessibilityLiveRegion="polite"
          style={{
            flex: 1,
            fontSize: type.size.sm,
            lineHeight: type.lineHeight(type.size.sm),
            color: color.ink,
          }}
        >
          {message}
        </AppText>
        <View testID="mic-notice-close" style={{ alignSelf: 'flex-start' }}>
          <IconButton label={t.common.close} onPress={props.onClose}>
            <CloseIcon color={color.ink} />
          </IconButton>
        </View>
      </View>
      <Button label={label} variant="secondary" busy={props.off.trying} onPress={fix} />
    </View>
  );
}
