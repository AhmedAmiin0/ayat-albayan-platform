import type { GrowingFieldProps } from '@ab/web-kit';

type Shared = 'label' | 'onChange' | 'onKeyDown' | 'placeholder';

export interface FullScreenEditorProps {
  /** The reply box's own text and keys: both boxes edit one draft. */
  field: Pick<GrowingFieldProps, Shared> & { value: string };
  /** The reply form its send button submits. */
  formId: string;
  send: { disabled: boolean; busy: boolean; label?: string | undefined };
  onClose: () => void;
}
