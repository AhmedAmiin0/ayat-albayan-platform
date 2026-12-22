import type { CrmField } from '@ab/shared';

export interface FieldFilterProps {
  fields: readonly CrmField[];
  onApply: (ask: { field: string; value: string }) => void;
  onClose: () => void;
}
