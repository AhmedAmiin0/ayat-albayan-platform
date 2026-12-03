import type { FieldProps } from '../../Field';
import type { FormMessages } from '../route-form.types';

type Passthrough =
  | 'autoComplete'
  | 'textContentType'
  | 'maxLength'
  | 'ltr'
  | 'secureTextEntry'
  | 'keyboardType'
  | 'required';

export interface TextFieldProps extends Pick<FieldProps, Passthrough> {
  label: string;
  hint?: string;
  /** Texts by issue message; a miss reads the shared text of its kind. */
  messages?: FormMessages;
}
