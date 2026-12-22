import { View } from 'react-native';
import { AppText } from '@ab/mobile-kit';
import type { WindowHintProps } from '@/inbox/composer/ComposerBox/ComposerBox.types';
import { useWindowHint } from './use-window-hint';

/** The hours left to reply, read whole with the minutes; nothing once the 24 h are over. */
export function WindowHint(props: WindowHintProps) {
  const hint = useWindowHint(props);
  if (hint.words === null) return null;
  return (
    <View accessible accessibilityLabel={hint.words.spoken} style={hint.row}>
      <View testID="window-dot" style={hint.dot} />
      <AppText style={hint.text}>{hint.words.short}</AppText>
    </View>
  );
}
