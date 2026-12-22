import { KeyboardScroll, Screen, space } from '@ab/mobile-kit';
import type { KeyboardScreenProps } from './KeyboardScreen.types';

/** A contacts screen with boxes to type in: the focused box scrolls above the keyboard. */
export function KeyboardScreen({ children }: KeyboardScreenProps) {
  return (
    <Screen>
      <KeyboardScroll
        testID="screen-keyboard"
        style={{ flex: 1, marginHorizontal: -space[4] }}
        contentContainerStyle={{
          gap: space[4],
          paddingHorizontal: space[4],
          paddingBottom: space[6],
        }}
      >
        {children}
      </KeyboardScroll>
    </Screen>
  );
}
