import { View } from 'react-native';
import { t } from '../../../../lib/i18n/i18n';
import { shape, space, type, useTheme } from '../../../../theme';
import { AppText } from '../../../../ui/primitives/AppText';
import { Button } from '../../../../ui/primitives/Button';
import type { UpdateBarCardProps } from './UpdateBarCard.types';

/** The message and its one action: the update waits for the person, it never restarts the app. */
export function UpdateBarCard({ onRestart }: UpdateBarCardProps) {
  const { color } = useTheme();
  return (
    <View
      testID="update-bar"
      accessibilityLiveRegion="polite"
      style={{
        flexDirection: 'row',
        alignItems: 'center',
        gap: space[2],
        paddingVertical: space[1],
        paddingHorizontal: space[3],
        borderRadius: shape.radius.lg,
        backgroundColor: color.actSoft,
      }}
    >
      <AppText
        style={{
          flex: 1,
          color: color.ink2,
          fontFamily: type.ui[600],
          fontSize: type.size.sm,
          lineHeight: type.lineHeight(type.size.sm),
        }}
      >
        {t.mobile.updates.ready}
      </AppText>
      <Button
        variant="secondary"
        label={t.mobile.updates.restart}
        accessibilityLabel={`${t.mobile.updates.restart}. ${t.mobile.updates.restartHint}`}
        onPress={onRestart}
      />
    </View>
  );
}
