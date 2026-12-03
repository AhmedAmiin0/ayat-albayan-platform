import { formErrorText } from '../error-text';
import { useFieldContext } from '../form-context';
import type { FormMessages } from '../route-form.types';

/** The bound field of the surrounding AppField: its value, its handlers and its text error. */
export function useTextField(messages: FormMessages | undefined) {
  const field = useFieldContext<string>();
  return {
    value: field.state.value,
    onChangeText: (text: string) => field.handleChange(text),
    onBlur: () => field.handleBlur(),
    error: formErrorText(field.state.meta.errors, messages),
  };
}
