import { TextInput } from 'react-native';
import type { GrowingFieldProps } from '../GrowingField.types';
import { useRnGrowingInput } from './use-rn-growing-input';

/**
 * React Native's multiline input: no textAlign, so the text runs the way it is typed. Capped at
 * the tallest box, it scrolls inside and follows the caret.
 */
export function RnGrowingInput(props: GrowingFieldProps) {
  const input = useRnGrowingInput(props);
  return <TextInput multiline {...input} />;
}
