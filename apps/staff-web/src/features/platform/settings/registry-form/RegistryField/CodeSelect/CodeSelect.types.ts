import type { ControlProps } from '@/features/platform/settings/registry-form/RegistryField/RegistryField.types';

export interface CodeSelectProps {
  control: ControlProps;
  value: string;
  options: readonly string[];
  onValue: (v: string) => void;
}
