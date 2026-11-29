import type { SettingDef } from '@ab/settings';
import type { ControlProps } from '@/features/platform/settings/registry-form/RegistryField/RegistryField.types';

export interface PickedControlProps {
  control: ControlProps;
  def: SettingDef;
  value: string;
  onValue: (value: string) => void;
}
