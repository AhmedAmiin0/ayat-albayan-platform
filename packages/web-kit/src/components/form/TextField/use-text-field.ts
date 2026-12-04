import type { ChangeEvent } from 'react';
import { formErrorText } from '@ab/web-kit/lib/form/error-text';
import { useFieldContext } from '@ab/web-kit/lib/form/form-context';
import type { FormMessages } from '@ab/client-core';

/** The bound field of the surrounding AppField: its value, its handlers and its text error. */
export function useTextField(messages: FormMessages | undefined) {
  const field = useFieldContext<string>();
  return {
    name: field.name,
    value: field.state.value,
    onChange: (e: ChangeEvent<HTMLInputElement>) => field.handleChange(e.target.value),
    onValue: (value: string) => field.handleChange(value),
    onBlur: () => field.handleBlur(),
    error: formErrorText(field.state.meta.errors, messages),
  };
}
