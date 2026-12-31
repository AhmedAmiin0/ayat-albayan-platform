import { View } from 'react-native';
import { ICON_PATHS } from '../../../chat-ui/icons/card-paths';
import { IconLine } from '../../../chat-ui/icons/IconLine';
import { type, useTheme } from '../../../theme';
import { AppText } from '../../../ui/primitives/AppText';
import { Button } from '../../../ui/primitives/Button';
import { LIVE_BAR as S } from '../live-bar.styles';
import type { LiveBarProps } from './LiveBar.types';

/** A room open now, pinned over a chat: what it is, a line about it and the one filled way in. */
export function LiveBar(p: LiveBarProps) {
  const { color } = useTheme();
  return (
    <View
      testID={p.testID}
      style={[S.shell, { backgroundColor: color.lapisWash, borderColor: color.rule }]}
    >
      <View style={[S.badge, { backgroundColor: color.raised }]}>
        <IconLine color={color.lapis} d={ICON_PATHS.video} />
      </View>
      <View accessible accessibilityRole="text" accessibilityLabel={p.label} style={S.words}>
        <AppText style={{ color: color.ink, fontFamily: type.ui[700], fontSize: type.size.sm }}>
          {p.title}
        </AppText>
        <AppText numberOfLines={2} style={{ color: color.ink2, fontSize: type.size.xs }}>
          {p.meta}
        </AppText>
      </View>
      <View style={S.action}>
        <Button
          label={p.action}
          accessibilityLabel={p.actionLabel ?? p.action}
          variant={p.quiet ? 'secondary' : 'primary'}
          onPress={p.onAction}
          busy={p.busy}
        />
      </View>
    </View>
  );
}
