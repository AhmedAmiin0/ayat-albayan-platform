import { View } from 'react-native';
import { t, Field, AppText, Button, type, useTheme } from '@ab/mobile-kit';
import { InlineConfirm } from '@/core/ui/feedback/InlineConfirm';
import type { CancelPackageProps } from './CancelPackage.types';
import { useCancelPackage } from './use-cancel-package';

/** A mistaken package is cancelled, never deleted; the API refuses one with money. */
export function CancelPackage(props: CancelPackageProps) {
  const { color } = useTheme();
  const warn = { fontFamily: type.ui[500], fontSize: type.size.sm, color: color.bad };
  const cancel = useCancelPackage(props);
  const c = t.subscriptions.cancel;
  if (!cancel.open) {
    return <Button variant="danger" label={props.actionLabel ?? c.action} onPress={() => cancel.setOpen(true)} />;
  }
  const lessons = cancel.lessons > 0 ? c.lessons.replace('{n}', String(cancel.lessons)) : null;
  return (
    <View style={{ gap: 10 }}>
      <Field
        label={c.reason}
        value={cancel.reason}
        maxLength={500}
        onChangeText={cancel.setReason}
      />
      {cancel.errorText ? (
        <AppText accessibilityRole="alert" style={warn}>
          {cancel.errorText}
        </AppText>
      ) : null}
      {lessons ? <AppText accessibilityRole="alert" style={warn}>{lessons}</AppText> : null}
      <InlineConfirm
        tone="danger"
        message={c.body}
        confirmLabel={cancel.run.isPending ? t.common.saving : c.confirm}
        cancelLabel={t.common.back}
        busy={cancel.run.isPending}
        onConfirm={cancel.confirm}
        onCancel={() => cancel.setOpen(false)}
      />
    </View>
  );
}
