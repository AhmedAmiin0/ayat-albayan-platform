import { ActivityIndicator, View } from 'react-native';
import type { SpinnerProps } from './Spinner.types';
import { HIDDEN } from './spinner.helpers';
import { useSpinner } from './use-spinner';

/**
 * A loading ring; with Reduce Motion a still one. Decorative: its button or screen says it is busy.
 */
export function Spinner({ color, size = 22 }: SpinnerProps) {
  const { still, big } = useSpinner(size);
  if (!still) {
    return <ActivityIndicator testID="media-spinner" size={big} color={color} {...HIDDEN} />;
  }
  return (
    <View
      testID="media-spinner"
      {...HIDDEN}
      style={{
        width: size,
        height: size,
        borderRadius: size / 2,
        borderWidth: 2,
        borderColor: color,
        opacity: 0.6,
      }}
    />
  );
}
