import { HintedField } from './HintedField';
import type { TextFieldProps } from './TextField.types';
import { useTextField } from './use-text-field';

/** A text input bound to its TanStack field: an issue shows under it, the hint below the input. */
export function TextField({ messages, ...props }: TextFieldProps) {
  const bound = useTextField(messages);
  return <HintedField {...props} {...bound} />;
}
