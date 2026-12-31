import { View } from 'react-native';
import { t } from '../../../../lib/i18n/i18n';
import { Button, IconButton, MicOffIcon } from '../../../../ui';
import { shape, space, useTheme } from '../../../../theme';
import { CloseIcon } from '../../room-icons';
import { cardSide } from './mic-notice.helpers';
import { MicLine } from './MicLine';
import type { MicNoticeProps } from './MicNotice.types';
import { useMicNotice } from './use-mic-notice';

/**
 * No one hears this person: why, and the one tap that helps. Two parts of the room's column drawn
 * as one card, since only the line may give way with large text.
 */
export function MicNotice(props: MicNoticeProps) {
  const { color } = useTheme();
  const { box, message, label, spoken, fix } = useMicNotice(props);
  return (
    <>
      <View
        testID={`room-mic-${props.off.problem}`}
        style={{
          ...cardSide,
          ...box,
          flexShrink: 1,
          marginTop: space[2],
          flexDirection: 'row',
          gap: space[2],
          borderTopStartRadius: shape.radius.lg,
          borderTopEndRadius: shape.radius.lg,
          backgroundColor: color.badSoft,
        }}
      >
        <View style={{ alignSelf: 'center' }}>
          <MicOffIcon color={color.ink} size={20} />
        </View>
        <MicLine message={message} said={props.off.said} />
        <IconButton label={t.common.close} onPress={props.onClose}>
          <CloseIcon color={color.ink} />
        </IconButton>
      </View>
      <View
        testID="mic-notice-fix"
        style={{
          ...cardSide,
          marginBottom: space[2],
          paddingTop: space[2],
          paddingBottom: space[3],
          borderBottomStartRadius: shape.radius.lg,
          borderBottomEndRadius: shape.radius.lg,
          backgroundColor: color.badSoft,
        }}
      >
        <Button
          label={label}
          accessibilityLabel={spoken}
          variant="secondary"
          busy={props.off.trying}
          onPress={fix}
        />
      </View>
    </>
  );
}
