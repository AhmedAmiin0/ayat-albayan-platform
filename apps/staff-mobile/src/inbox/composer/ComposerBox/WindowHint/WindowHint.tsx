import { View } from 'react-native';
import { AppText } from '@ab/mobile-kit';
import type { WindowHintProps } from '@/inbox/composer/ComposerBox/ComposerBox.types';
import { useWindowHint } from './use-window-hint';

/** The hours left to reply, read whole with the minutes; after 24 h a template only. */
export function WindowHint(props: WindowHintProps) {
  const hint = useWindowHint(props);
  return (
    <View accessible accessibilityLabel={hint.spoken} style={hint.row}>
      <View testID="window-dot" style={hint.dot} />
      <AppText style={hint.text}>{hint.short}</AppText>
    </View>
  );
}
