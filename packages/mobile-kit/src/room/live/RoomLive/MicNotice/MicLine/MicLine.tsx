import { ScrollView } from 'react-native';
import { AppText } from '../../../../../ui';
import { type, useTheme } from '../../../../../theme';
import type { MicLineProps } from './MicLine.types';
import { useMicLine } from './use-mic-line';

/** The one part of the card that gives way with large text: it scrolls. */
export function MicLine({ message, said }: MicLineProps) {
  const { color } = useTheme();
  const { scroll, hint } = useMicLine();
  return (
    <ScrollView
      testID="mic-notice-scroll"
      ref={scroll}
      persistentScrollbar
      onLayout={hint}
      style={{ flex: 1 }}
      contentContainerStyle={{ flexGrow: 1, justifyContent: 'center' }}
    >
      <AppText
        // A new line each time: TalkBack passes over words that did not change.
        key={said}
        accessibilityLiveRegion="polite"
        style={{
          fontSize: type.size.sm,
          lineHeight: type.lineHeight(type.size.sm),
          color: color.ink,
        }}
      >
        {message}
      </AppText>
    </ScrollView>
  );
}
