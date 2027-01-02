import { View } from 'react-native';
import { t, Button } from '@ab/mobile-kit';

interface SheetActionsProps {
  label: string;
  busy: boolean;
  /** Nothing to confirm yet: the sheet says why. */
  disabled?: boolean;
  onConfirm: () => void;
  onCancel: () => void;
  danger?: boolean;
}

export function SheetActions({
  label,
  busy,
  disabled = false,
  onConfirm,
  onCancel,
  danger = false,
}: SheetActionsProps) {
  return (
    <View style={{ flexDirection: 'row', gap: 8 }}>
      <View style={{ flex: 1 }}>
        <Button variant="secondary" label={t.common.back} onPress={onCancel} />
      </View>
      <View style={{ flex: 1 }}>
        <Button
          variant={danger ? 'danger' : 'primary'}
          label={busy ? t.common.saving : label}
          busy={busy}
          disabled={disabled}
          onPress={() => (busy ? undefined : onConfirm())}
        />
      </View>
    </View>
  );
}
