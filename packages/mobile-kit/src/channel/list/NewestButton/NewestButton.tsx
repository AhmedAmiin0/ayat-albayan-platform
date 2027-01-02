import { View } from 'react-native';
import { t } from '../../../lib/i18n/i18n';
import { Button } from '../../../ui/primitives/Button';
import { Chevron } from '../../../ui/primitives/Chevron';
import type { NewestButtonProps } from './NewestButton.types';
import { FLOAT } from './newest-button.helpers';

/** Messages arrived below the reader, who is scrolled up: it leads to the newest one. */
export function NewestButton({ shown, onPress }: NewestButtonProps) {
  if (!shown) return null;
  return (
    <View accessibilityLiveRegion="polite" pointerEvents="box-none" style={FLOAT}>
      <Button
        variant="secondary"
        label={t.studentChannel.newMessages}
        accessibilityHint={t.inbox.jumpLatest}
        icon={(ink) => <Chevron to="down" color={ink} />}
        onPress={onPress}
      />
    </View>
  );
}
