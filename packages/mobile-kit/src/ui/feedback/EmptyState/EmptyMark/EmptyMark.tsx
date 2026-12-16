import Svg, { Path } from 'react-native-svg';
import { useTheme } from '../../../../theme';

/** docs/07 §10: the empty state's 56px gold double-outline rhombus (never the rosette). */
export function EmptyMark() {
  const { color } = useTheme();
  return (
    <Svg
      testID="empty-mark"
      viewBox="0 0 56 56"
      width={56}
      height={56}
      color={color.gold}
      accessibilityElementsHidden
      importantForAccessibility="no-hide-descendants"
    >
      <Path d="M28 4 52 28 28 52 4 28Z" fill="none" stroke="currentColor" strokeWidth={1.5} />
      <Path
        d="M28 11 45 28 28 45 11 28Z"
        fill="none"
        stroke="currentColor"
        strokeWidth={1}
        strokeDasharray="1.5 3"
      />
    </Svg>
  );
}
