import { View } from 'react-native';
import { AppText, Button, ErrorLine, shape, t, type, useTheme } from '@ab/mobile-kit';
import { Note } from '@/core/ui/feedback/Note';
import type { IssuedValueProps } from './IssuedValue.types';
import { useIssuedValue } from './use-issued-value';

/** The one-time value itself, with the two ways to hand it on. */
export function IssuedValue({ credential }: IssuedValueProps) {
  const { color } = useTheme();
  const v = useIssuedValue(credential.value);
  return (
    <View style={{ gap: 10 }}>
      <AppText
        accessibilityRole="alert"
        style={{ fontFamily: type.ui[500], fontSize: type.size.sm, color: color.ink }}
      >
        {t.users.result.once}
      </AppText>
      <AppText style={{ fontFamily: type.ui[600], fontSize: type.size.xs, color: color.ink2 }}>
        {t.users.result[credential.kind]}
      </AppText>
      <AppText
        selectable
        testID="issued-credential"
        style={{
          writingDirection: 'ltr',
          padding: 10,
          borderWidth: 1,
          borderColor: color.rule,
          borderRadius: shape.radius.md,
          backgroundColor: color.sunk,
          fontSize: type.size.base,
          color: color.ink,
        }}
      >
        {credential.value}
      </AppText>
      <Button label={t.users.result.copy} onPress={v.copy} />
      {v.copied ? <Note alert>{t.users.result.copied}</Note> : null}
      {v.failed ? <ErrorLine message={t.common.error} /> : null}
      <Note>{t.mobileUsers.copyHint}</Note>
      <Button variant="secondary" label={t.mobileUsers.share} onPress={v.share} />
    </View>
  );
}
