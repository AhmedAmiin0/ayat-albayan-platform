import type { TextSpan } from '@ab/core';
import type { Ref } from 'react';

export type GrowingSize = 'base' | 'lg';

/** What a caller may do to the box from code: the text itself is set through `value`. */
export interface GrowingFieldHandle {
  focus: () => void;
  blur: () => void;
}

export interface GrowingFieldProps {
  /** The text; a new value from code (a prefill, an inserted reply, a clear) replaces the box's. */
  value: string;
  onChangeText: (text: string) => void;
  /** The spoken name, and the placeholder unless one is given. */
  label: string;
  placeholder?: string;
  /** The tallest the box grows; past it the text scrolls inside, with no indicator. */
  maxHeight: number;
  size?: GrowingSize;
  maxLength?: number;
  autoFocus?: boolean;
  /** Where the caret is (an emoji goes in there). */
  onSelectionChange?: (selection: TextSpan) => void;
  onFocus?: () => void;
  onBlur?: () => void;
  fieldRef?: Ref<GrowingFieldHandle | null>;
  testID?: string;
}
