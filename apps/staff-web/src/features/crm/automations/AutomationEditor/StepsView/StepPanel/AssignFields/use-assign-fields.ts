import { t } from '@ab/web-kit';
import { usePeopleOptions } from '@/features/crm/automations/api';
import type { AssignFieldsProps } from './AssignFields.types';

export function useAssignFields({ step, onChange }: AssignFieldsProps) {
  const people = usePeopleOptions();
  return {
    options: [{ value: 'turn', label: t.crm.automations.assignTurn }, ...people],
    setTo: (to: string) => onChange({ ...step, to }),
  };
}
