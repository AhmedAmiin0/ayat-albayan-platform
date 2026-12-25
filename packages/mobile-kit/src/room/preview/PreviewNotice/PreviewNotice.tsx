import { View } from 'react-native';
import { AppText, Button } from '../../../ui';
import { space, type, useTheme } from '../../../theme';
import type { PreviewNoticeProps } from './PreviewNotice.types';
import { refusalView } from './preview-notice.helpers';

/** What the phone refuses now; joining goes on without it. */
export function PreviewNotice(props: PreviewNoticeProps) {
  const { color } = useTheme();
  const { line, Icon, fix } = refusalView(props);
  const { devices, why } = props.refusal;
  return (
    <View testID={`room-notice-${devices}-${why}`} style={{ gap: space[2] }}>
      <View style={{ flexDirection: 'row', alignItems: 'center', gap: space[2] }}>
        <Icon color={color.coverInk} size={20} />
        <AppText
          accessibilityLiveRegion="polite"
          style={{
            flex: 1,
            fontSize: type.size.sm,
            lineHeight: type.lineHeight(type.size.sm),
            color: color.coverInk,
          }}
        >
          {line}
        </AppText>
      </View>
      <Button label={fix.label} variant="secondary" onPress={fix.onPress} />
    </View>
  );
}
