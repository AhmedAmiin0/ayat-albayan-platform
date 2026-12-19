import type { ComponentProps, Ref } from 'react';

type Native = Omit<ComponentProps<'textarea'>, 'rows' | 'style' | 'aria-label' | 'ref'>;

export interface GrowingFieldProps extends Native {
  /** The accessible name: a chat composer shows no visible label. */
  label: string;
  ref?: Ref<HTMLTextAreaElement> | undefined;
}
