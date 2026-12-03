import type { ComponentProps } from 'react';
import type { FormMessages } from '@ab/web-kit/lib/form/route-form.types';

type Passthrough = 'dir' | 'autoComplete' | 'maxLength' | 'inputMode' | 'type';

export interface TextFieldProps extends Pick<ComponentProps<'input'>, Passthrough> {
  label: string;
  hint?: string;
  required?: boolean;
  /** Texts by issue message; a miss reads the shared text of its kind. */
  messages?: FormMessages;
}
