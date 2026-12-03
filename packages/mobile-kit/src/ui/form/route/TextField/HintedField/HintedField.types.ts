import type { FieldProps } from '../../../Field';

export interface HintedFieldProps extends FieldProps {
  /** The field's own message, announced as an alert under it. */
  error?: string;
  /** A short line under the input (format, length). */
  hint?: string;
}
