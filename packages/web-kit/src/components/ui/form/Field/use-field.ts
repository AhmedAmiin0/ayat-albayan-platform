import { useId } from 'react';
import type { UseFieldOptions } from './Field.types';
import { controlOf, describedByOf } from './field.helpers';

export function useField({ id, hint, error, required }: UseFieldOptions) {
  const auto = useId();
  const controlId = id ?? auto;
  const hintId = `${controlId}-hint`;
  const errorId = `${controlId}-error`;
  const describedBy = describedByOf([hint && hintId, error && errorId]);
  const control = controlOf({ id: controlId, describedBy, error, required });
  return { controlId, hintId, errorId, control };
}
