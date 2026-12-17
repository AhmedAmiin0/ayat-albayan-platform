import { View } from 'react-native';
import Svg, { Path } from 'react-native-svg';
import { type ChatIconProps, hiddenIcon } from '../IconLine';
import { mirrored } from '../mirrored';

/** Points toward the inline-end round button; mirrored in Arabic as the bar follows the phone. */
export function SendIcon({ color, size = 20 }: ChatIconProps) {
  return (
    <View testID="send-icon" style={mirrored()}>
      <Svg
        {...hiddenIcon}
        viewBox="0 0 24 24"
        width={size}
        height={size}
        fill="none"
        stroke={color}
        strokeWidth={1.9}
        strokeLinecap="round"
        strokeLinejoin="round"
      >
        <Path d="M4 12 3 4l18 8-18 8 1-8Zm0 0h8" />
      </Svg>
    </View>
  );
}
