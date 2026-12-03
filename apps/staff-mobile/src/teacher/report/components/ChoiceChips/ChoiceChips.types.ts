import type { View } from 'react-native';

export interface ChoiceChipsProps<V extends string> {
  /** The question text is verbatim from the original Google Form. */
  label: string;
  items: readonly { value: V; label: string }[];
  value: V | null;
  onChange: (value: V) => void;
  disabled?: boolean;
  /** The last submit stopped on this question. */
  invalid?: boolean;
  /** Marked «*» and announced as required, like the form's required questions. */
  required?: boolean;
  /** Where useScrollToInvalid finds this question. */
  register?: (node: View | null) => void;
}
