import { View } from 'react-native';
import { t, AppText, Button, type, useTheme } from '@ab/mobile-kit';
import type { LinkDoneProps } from './LinkDone.types';

/** After the answer: linked now or already linked to this family, then back to the chat. */
export function LinkDone({ linked, onBack }: LinkDoneProps) {
  const { color } = useTheme();
  return (
    <View style={{ gap: 12 }}>
      <AppText
        accessibilityRole="alert"
        style={{
          fontFamily: type.ui[600],
          fontSize: type.size.body,
          lineHeight: type.lineHeight(type.size.body),
          color: color.ink,
        }}
      >
        {linked ? t.inbox.linkFamily.done : t.inbox.linkFamily.already}
      </AppText>
      <Button label={t.inbox.subscription.backToChat} onPress={onBack} />
    </View>
  );
}
