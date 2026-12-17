import type { NumberDraft } from '@/features/messaging/numbers/form/number-form';

export interface ProviderFieldsProps {
  draft: NumberDraft;
  onChange: (patch: Partial<NumberDraft>) => void;
}
