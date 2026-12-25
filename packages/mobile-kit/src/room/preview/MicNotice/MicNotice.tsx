import { View } from 'react-native';
import { t } from '../../../lib/i18n/i18n';
import { AppText, Button, ButtonRow, MicOffIcon } from '../../../ui';
import { space, type, useTheme } from '../../../theme';
import type { MicNoticeProps } from './MicNotice.types';
import { useMicNotice } from './use-mic-notice';

/** No one hears this person: why, and the one tap that helps. */
export function MicNotice(props: MicNoticeProps) {
  const { color } = useTheme();
  const { message, label, fix } = useMicNotice(props);
  return (
    <View testID={`room-mic-${props.problem}`} style={{ gap: space[2] }}>
      <View style={{ flexDirection: 'row', alignItems: 'center', gap: space[2] }}>
        <MicOffIcon color={color.coverInk} size={20} />
        <AppText
          accessibilityLiveRegion="polite"
          style={{
            flex: 1,
            fontSize: type.size.sm,
            lineHeight: type.lineHeight(type.size.sm),
            color: color.coverInk,
          }}
        >
          {message}
        </AppText>
      </View>
      <ButtonRow>
        <Button label={label} variant="secondary" onPress={fix} />
        {props.onClose ? (
          <Button label={t.common.close} variant="secondary" onPress={props.onClose} />
        ) : null}
      </ButtonRow>
    </View>
  );
}
