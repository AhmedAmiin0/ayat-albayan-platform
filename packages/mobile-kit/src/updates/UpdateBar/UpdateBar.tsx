import { View } from 'react-native';
import { UpdateBarCard } from './UpdateBarCard';
import type { UpdateBarProps } from './UpdateBar.types';
import { useUpdateBar } from './use-update-bar';

const GUTTER = 16;

/**
 * A card under the top safe area (as the reconnecting bar): it pushes the screen down, never covers
 * it, and shows only after an update finished downloading. Nothing animates, so Reduce Motion needs
 * no variant.
 */
export function UpdateBar(props: UpdateBarProps) {
  const { ready, inset, background, onRestart } = useUpdateBar(props);
  if (!ready) return null;
  return (
    <View
      testID="update-bar-frame"
      style={{
        paddingTop: inset,
        paddingBottom: GUTTER / 2,
        paddingHorizontal: GUTTER,
        backgroundColor: background,
      }}
    >
      <UpdateBarCard onRestart={onRestart} />
    </View>
  );
}
