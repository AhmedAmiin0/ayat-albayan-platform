import { View } from 'react-native';
import { space, useTheme } from '../../../../theme';
import { t } from '../../../../lib/i18n/i18n';
import { AppText } from '../../../primitives/AppText';
import { LiquidGlass } from './LiquidGlass';

const CAPSULE = {
  height: 54,
  borderRadius: 27,
  justifyContent: 'center',
  alignItems: 'center',
} as const;

/**
 * The glass behind an Arabic and an LTR label, in the current scheme (flip the device to dark).
 * It has no motion of its own, so reduced motion changes nothing; it takes no touches and screen
 * readers skip it, so the tabs above it keep their 54pt targets, roles and names.
 */
export function LiquidGlassShowcase() {
  const { color } = useTheme();
  return (
    <View style={{ gap: space[4], padding: space[4], backgroundColor: color.margin }}>
      <View testID="showcase-rtl" style={CAPSULE}>
        <LiquidGlass testID="showcase-glass-rtl" />
        <AppText>{t.mobileNav.tabsLabel}</AppText>
      </View>
      <View testID="showcase-ltr" style={[CAPSULE, { direction: 'ltr' }]}>
        <LiquidGlass testID="showcase-glass-ltr" />
        <AppText>AB-0042</AppText>
      </View>
    </View>
  );
}
