import { View } from 'react-native';
import { t } from '../../../../lib/i18n/i18n';
import { space, useTheme } from '../../../../theme';
import { IconButton, Notice } from '../../../../ui';
import { CloseIcon } from '../../room-icons';
import type { StaffNoticeProps } from './StaffNotice.types';
import { staffText } from './staff-notice.helpers';

/** The staff turned one's own microphone or camera off. */
export function StaffNotice({ controls }: StaffNoticeProps) {
  const { color } = useTheme();
  const text = staffText(controls);
  if (!text) return null;
  return (
    <View
      style={{
        flexDirection: 'row',
        alignItems: 'center',
        paddingHorizontal: space[2],
        paddingBottom: space[2],
      }}
    >
      <View style={{ flex: 1 }}>
        <Notice message={text.message} />
      </View>
      {text.closes ? (
        <IconButton label={t.common.close} onPress={controls.closeStaffNotice}>
          <CloseIcon color={color.coverInk} />
        </IconButton>
      ) : null}
    </View>
  );
}
