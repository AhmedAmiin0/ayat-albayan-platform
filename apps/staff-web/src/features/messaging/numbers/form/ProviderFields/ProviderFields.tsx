import { EvolutionFields } from '@/features/messaging/numbers/form/EvolutionFields';
import { MetaAppPicker } from '@/features/messaging/numbers/meta-apps';
import type { ProviderFieldsProps } from './ProviderFields.types';

/** Evolution has its engine and switch; only a Meta number may read a saved Meta app. */
export function ProviderFields({ draft, onChange }: ProviderFieldsProps) {
  if (draft.provider === 'evolution') return <EvolutionFields draft={draft} onChange={onChange} />;
  if (draft.provider !== 'meta') return null;
  return (
    <MetaAppPicker
      value={draft.meta_app_id}
      onChange={(meta_app_id) => onChange({ meta_app_id })}
    />
  );
}
