import { View } from 'react-native';
import { shape, space, useTheme } from '../../../../../theme';
import { Button } from '../../../../../ui';
import { cardSide } from '../device-notice.helpers';
import type { NoticeFixProps } from './NoticeFix.types';

/** The card's lower part: the one tap that helps, which never gives way. */
export function NoticeFix({ device, label, spoken, busy, onFix }: NoticeFixProps) {
  const { color } = useTheme();
  return (
    <View
      testID={`${device}-notice-fix`}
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
        busy={busy}
        onPress={onFix}
      />
    </View>
  );
}
