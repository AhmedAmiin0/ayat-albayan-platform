import { PasswordInput } from '@ab/web-kit/auth/PasswordInput';
import { Field } from '@ab/web-kit/components/ui/form/Field';
import { Input } from '@ab/web-kit/components/ui/form/Input';
import type { TextFieldProps } from './TextField.types';
import { useTextField } from './use-text-field';

/**
 * A text input bound to its TanStack field: the hint and any issue show under it. A password keeps
 * the kit password input, its LTR island and its show toggle.
 */
export function TextField({ label, hint, required, messages, ...input }: TextFieldProps) {
  const { error, onValue, ...bound } = useTextField(messages);
  return (
    <Field label={label} hint={hint} required={required} error={error}>
      {(control) =>
        input.type === 'password' ? (
          <PasswordInput
            {...control}
            value={bound.value}
            onValue={onValue}
            autoComplete={input.autoComplete}
          />
        ) : (
          <Input {...control} {...input} {...bound} />
        )
      }
    </Field>
  );
}
