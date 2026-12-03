import { useId } from 'react';
import type { FieldControlProps, FieldProps, FieldWiring } from './Field.types';

type FieldState = Pick<FieldProps, 'hint' | 'error' | 'required'>;

/** The control's aria links: described by the hint and the error, invalid and required flags. */
function controlOf(controlId: string, { hint, error, required }: FieldState): FieldControlProps {
  const describedBy = [hint && `${controlId}-hint`, error && `${controlId}-error`]
    .filter(Boolean)
    .join(' ');
  const control: FieldControlProps = { id: controlId };
  if (describedBy) control['aria-describedby'] = describedBy;
  if (error) control['aria-invalid'] = true;
  if (required) control['aria-required'] = true;
  return control;
}

/** The control's id (given or generated) and its aria links to the label, hint and error. */
export function useField({ id, ...state }: FieldState & Pick<FieldProps, 'id'>): FieldWiring {
  const auto = useId();
  const controlId = id ?? auto;
  return {
    control: controlOf(controlId, state),
    controlId,
    hintId: `${controlId}-hint`,
    errorId: `${controlId}-error`,
  };
}
