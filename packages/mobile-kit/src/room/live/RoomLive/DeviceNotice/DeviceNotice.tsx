import { View } from 'react-native';
import { t } from '../../../../lib/i18n/i18n';
import { IconButton } from '../../../../ui';
import { shape, space, useTheme } from '../../../../theme';
import { CloseIcon } from '../../room-icons';
import { NoticeLine } from '../NoticeLine';
import { cardSide } from './device-notice.helpers';
import type { DeviceNoticeProps } from './DeviceNotice.types';
import { NoticeFix } from './NoticeFix';
import { useDeviceNotice } from './use-device-notice';

/**
 * One's own microphone or camera is off: why, and the one tap that helps. Two parts of the room's
 * column drawn as one card, since only the line may give way with large text.
 */
export function DeviceNotice(props: DeviceNoticeProps) {
  const { color } = useTheme();
  const { box } = useDeviceNotice(props);
  return (
    <>
      <View
        testID={`room-${props.device}-${props.problem}`}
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
          <props.Icon color={color.ink} size={20} />
        </View>
        <NoticeLine
          testID={`${props.device}-notice-scroll`}
          message={props.message}
          ink={color.ink}
          said={props.said}
        />
        <IconButton label={t.common.close} onPress={props.onClose}>
          <CloseIcon color={color.ink} />
        </IconButton>
      </View>
      <NoticeFix {...props} />
    </>
  );
}
