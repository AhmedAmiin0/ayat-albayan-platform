import { t } from '@ab/web-kit';
import { useTagOptions } from '@/features/crm/automations/api';
import type { TagFieldsProps } from './TagFields.types';

const w = t.crm.automations;
const ops = [
  { value: 'add', label: w.add },
  { value: 'remove', label: w.remove },
];

export function useTagFields({ step, onChange }: TagFieldsProps) {
  return {
    ops,
    tags: useTagOptions(),
    setOp: (op: string) => onChange({ ...step, op: op === 'remove' ? 'remove' : 'add' }),
    setTag: (tag: string) => onChange({ ...step, tag_id: tag }),
  };
}
