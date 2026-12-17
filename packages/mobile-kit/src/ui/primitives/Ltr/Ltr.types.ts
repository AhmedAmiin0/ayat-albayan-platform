import type { TextProps } from 'react-native';

export interface LtrProps extends Omit<TextProps, 'children'> {
  /** Code, E.164 phone (format it with formatPhone), email or URL. */
  children: string;
}
