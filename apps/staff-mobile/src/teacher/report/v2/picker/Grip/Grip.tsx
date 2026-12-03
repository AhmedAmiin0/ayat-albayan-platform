import { View } from 'react-native';
import { shape, useTheme } from '@ab/mobile-kit';

/** The sheet's drag handle (decorative). */
export function Grip() {
  const { color } = useTheme();
  const size = { width: 40, height: 4, borderRadius: shape.radius.pill };
  return <View style={{ alignSelf: 'center', backgroundColor: color.ruleStrong, ...size }} />;
}
