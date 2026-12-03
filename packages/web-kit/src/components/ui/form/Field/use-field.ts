import { useId } from 'react';
import type { FieldControlProps, FieldProps } from './Field.types';

export function useField({
  id,
  hint,
  error,
  required,
}: Pick<FieldProps, 'id' | 'hint' | 'error' | 'required'>) {
  const auto = useId();
  const controlId = id ?? auto;
  const hintId = `${controlId}-hint`;
  const errorId = `${controlId}-error`;
  const describedBy = [hint && hintId, error && errorId].filter(Boolean).join(' ');
  const control: FieldControlProps = { id: controlId };
  if (describedBy) control['aria-describedby'] = describedBy;
  if (error) control['aria-invalid'] = true;
  if (required) control['aria-required'] = true;
  return { controlId, hintId, errorId, control };
}
