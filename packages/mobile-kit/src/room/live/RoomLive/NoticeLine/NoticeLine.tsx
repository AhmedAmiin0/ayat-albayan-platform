import { ScrollView } from 'react-native';
import { AppText } from '../../../../ui';
import { type } from '../../../../theme';
import type { NoticeLineProps } from './NoticeLine.types';
import { useNoticeLine } from './use-notice-line';

/** The one part of a notice that gives way with large text: it scrolls. */
export function NoticeLine({ testID, message, said, ink }: NoticeLineProps) {
  const { scroll, hint } = useNoticeLine();
  return (
    <ScrollView
      testID={testID}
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
          color: ink,
        }}
      >
        {message}
      </AppText>
    </ScrollView>
  );
}
