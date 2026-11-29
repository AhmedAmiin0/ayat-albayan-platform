import { ResetButton } from '@/features/platform/settings/registry-form/ResetButton';
import type { RegistryResetProps } from './RegistryReset.types';

/** Shown only once the value differs from its default. */
export function RegistryReset({ settingKey, state, name }: RegistryResetProps) {
  if (state.atDefault(settingKey)) return null;
  return <ResetButton name={name} onClick={() => state.reset(settingKey)} />;
}
