import { View } from 'react-native';
import { t, Field, AppText, Button } from '@ab/mobile-kit';
import { InlineConfirm } from '@/core/ui/feedback/InlineConfirm';
import type { CancelPackageProps } from './CancelPackage.types';
import { useCancelPackage } from './use-cancel-package';

/** A mistaken package is cancelled, never deleted; the API refuses one with money. */
export function CancelPackage(props: CancelPackageProps) {
  const cancel = useCancelPackage(props);
  if (!cancel.open) {
    return (
      <Button
        variant="danger"
        label={props.actionLabel ?? cancel.c.action}
        onPress={() => cancel.setOpen(true)}
      />
    );
  }
  return (
    <View style={{ gap: 10 }}>
      <Field
        label={cancel.c.reason}
        value={cancel.reason}
        maxLength={500}
        onChangeText={cancel.setReason}
      />
      {cancel.errorText ? (
        <AppText accessibilityRole="alert" style={cancel.warn}>
          {cancel.errorText}
        </AppText>
      ) : null}
      {cancel.lessonsText ? (
        <AppText accessibilityRole="alert" style={cancel.warn}>
          {cancel.lessonsText}
        </AppText>
      ) : null}
      <InlineConfirm
        tone="danger"
        message={cancel.c.body}
        confirmLabel={cancel.run.isPending ? t.common.saving : cancel.c.confirm}
        cancelLabel={t.common.back}
        busy={cancel.run.isPending || cancel.checking}
        onConfirm={cancel.confirm}
        onCancel={() => cancel.setOpen(false)}
      />
    </View>
  );
}
