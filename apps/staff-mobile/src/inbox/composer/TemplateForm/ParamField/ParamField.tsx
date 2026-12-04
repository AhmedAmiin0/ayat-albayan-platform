import { Field } from '@ab/mobile-kit';
import { FreeTextField } from '@/inbox/composer/free-text/FreeTextField';
import type { ParamFieldProps } from './ParamField.types';

export function ParamField({
  slot,
  label,
  editable,
  free,
  body,
  value,
  onChange,
}: ParamFieldProps) {
  if (slot === free) return <FreeTextField {...{ body, slot, value }} onChange={onChange} />;
  return <Field label={label} editable={editable} value={value} onChangeText={onChange} />;
}
