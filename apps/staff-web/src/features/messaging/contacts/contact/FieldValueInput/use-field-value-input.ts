import { useId } from 'react';
import type { FieldValueInputProps } from './FieldValueInput.types';
import { CONTROLS } from './field-value-input.helpers';

/** The field kind's control: an input of its type, or a select of its choices. */
export function useFieldValueInput({ field }: FieldValueInputProps) {
  const control = CONTROLS[field.kind];
  return { id: useId(), input: control.input, options: control.options(field) };
}
