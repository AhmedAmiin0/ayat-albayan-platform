import { View } from 'react-native';
import { space, useTheme } from '../../../../theme';
import { BookRefused } from './BookRefused';

const noop = () => undefined;
const FRAMES = (['rtl', 'ltr'] as const).flatMap((direction) =>
  [360, 390].map((width) => ({ key: `showcase-${direction}-${width}`, direction, width })),
);

/**
 * The line over the room's controls, on a 360 and a 390 pt phone in RTL and LTR, in the current
 * scheme (flip the device to dark). It is said politely and goes by itself: there is nothing to
 * press, so no 44 pt target.
 */
export function BookRefusedShowcase() {
  const { color } = useTheme();
  return (
    <View style={{ gap: space[4], backgroundColor: color.cover }}>
      {FRAMES.map(({ key, ...frame }) => (
        <View key={key} testID={key} style={{ ...frame, paddingTop: space[2] }}>
          <BookRefused onDone={noop} />
        </View>
      ))}
    </View>
  );
}
