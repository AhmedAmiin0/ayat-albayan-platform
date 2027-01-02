import { View } from 'react-native';
import { t } from '../../../../lib/i18n/i18n';
import { shape, space, useTheme } from '../../../../theme';
import { IconButton } from '../../../../ui';
import { CloseIcon } from '../../room-icons';
import { NoticeLine } from '../NoticeLine';
import type { StaffNoticeProps } from './StaffNotice.types';
import { staffText } from './staff-notice.helpers';

/**
 * The staff turned one's own microphone or camera off. It takes as much of the room as a device's
 * own card at most, so that the videos stay with large text.
 */
export function StaffNotice({ controls }: StaffNoticeProps) {
  const { color, elevation } = useTheme();
  const text = staffText(controls);
  if (!text) return null;
  return (
    <View
      testID="staff-notice"
      style={{
        maxHeight: '30%',
        marginHorizontal: space[2],
        marginBottom: space[2],
        paddingHorizontal: space[3],
        paddingVertical: space[2],
        flexDirection: 'row',
        gap: space[2],
        borderRadius: shape.radius.lg,
        backgroundColor: color.inverse,
        boxShadow: elevation.toast,
      }}
    >
      <NoticeLine testID="staff-notice-scroll" message={text.message} ink={color.onInverse} />
      {text.closes ? (
        <IconButton variant="inverse" label={t.common.close} onPress={controls.closeStaffNotice}>
          <CloseIcon color={color.onInverse} />
        </IconButton>
      ) : null}
    </View>
  );
}
