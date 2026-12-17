import { View } from 'react-native';
import { shape, space, useTheme } from '../../../../../theme';
import type { FollowDotProps } from './FollowDot.types';

/** The banner's state dot: lapis while she follows the teacher, amber while she reads alone. */
export function FollowDot({ browsing }: FollowDotProps) {
  const { color } = useTheme();
  return (
    <View
      testID={browsing ? 'mushaf-follow-dot-alone' : 'mushaf-follow-dot-following'}
      style={{
        width: space[2],
        height: space[2],
        borderRadius: shape.radius.pill,
        backgroundColor: browsing ? color.act : color.lapis,
      }}
    />
  );
}
