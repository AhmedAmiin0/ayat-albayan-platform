import { Button, type ButtonVariant } from '@ab/mobile-kit';

/** The screen reader hears whose lesson the action is for. */
export function RowButton({ label, variant, who, busy, onPress }: {
  label: string;
  variant: ButtonVariant;
  who: string;
  busy: boolean;
  onPress: () => void;
}) {
  return (
    <Button
      variant={variant}
      label={label}
      accessibilityLabel={`${label} — ${who}`}
      busy={busy}
      onPress={onPress}
    />
  );
}
