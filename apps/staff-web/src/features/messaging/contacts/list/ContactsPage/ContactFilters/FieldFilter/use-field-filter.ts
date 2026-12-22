import { useState } from 'react';
import type { FieldFilterProps } from './FieldFilter.types';

/** First the field, then a value in that field's own control; a new field clears the value. */
export function useFieldFilter({ fields, onApply }: FieldFilterProps) {
  const [fieldId, setFieldId] = useState('');
  const [value, setValue] = useState('');
  const field = fields.find((f) => f.id === fieldId) ?? null;
  return {
    fieldId,
    field,
    value,
    pickField: (id: string) => {
      setFieldId(id);
      setValue('');
    },
    setValue,
    ready: field !== null && value.trim() !== '',
    apply: () => onApply({ field: fieldId, value: value.trim() }),
  };
}
