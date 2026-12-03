import { Field } from '@ab/web-kit/components/ui/form/Field';
import { Input } from '@ab/web-kit/components/ui/form/Input';
import type { TextFieldProps } from './TextField.types';
import { useTextField } from './use-text-field';

/** A text input bound to its TanStack field: the hint and any issue show under it. */
export function TextField({ label, hint, required, messages, ...input }: TextFieldProps) {
  const { error, ...bound } = useTextField(messages);
  return (
    <Field label={label} hint={hint} required={required} error={error}>
      {(control) => <Input {...control} {...input} {...bound} />}
    </Field>
  );
}
