import type { ControlState, FieldControlProps } from './Field.types';

export const describedByOf = (ids: readonly (string | false | undefined)[]) =>
  ids.filter(Boolean).join(' ');

export const controlOf = ({
  id,
  describedBy,
  error,
  required,
}: ControlState): FieldControlProps => ({
  id,
  ...(describedBy ? { 'aria-describedby': describedBy } : {}),
  ...(error ? { 'aria-invalid': true } : {}),
  ...(required ? { 'aria-required': true } : {}),
});
