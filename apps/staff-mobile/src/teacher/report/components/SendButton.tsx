import { useStudentForm } from '@ab/client-core';
import { ActivityIndicator } from 'react-native';
import { t, Button } from '@ab/mobile-kit';

interface SendButtonProps {
  label: string;
  /** The report was sent before: the button saves a correction of it. */
  again: boolean;
  pending: boolean;
  /** The lesson has not started yet: not usable, not busy. */
  disabled: boolean;
  onPress: () => void;
}

const spinner = (color: string) => (
  <ActivityIndicator testID="send-spinner" size="small" color={color} />
);

export function SendButton({ label, again, pending, disabled, onPress }: SendButtonProps) {
  const { name } = useStudentForm();
  const named = again ? t.reports.group.resend : t.reports.group.send;
  const words = name === null ? label : named.replace('{name}', name);
  return (
    <Button
      label={pending ? t.reports.submitting : words}
      busy={pending}
      disabled={disabled}
      icon={pending ? spinner : undefined}
      onPress={onPress}
    />
  );
}
