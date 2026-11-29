import type { IntDef, IntListDef } from '@ab/settings';
import type { KindRowProps } from '@/features/platform/settings/registry-form/RegistryField/RegistryField.types';

export interface CountRowsProps extends KindRowProps {
  def: IntDef | IntListDef;
}
