import { growingNativeOn } from './growing-field.registry';
import type { GrowingFieldProps } from './GrowingField.types';
import { NativeGrowingInput } from './NativeGrowingInput';
import { RnGrowingInput } from './RnGrowingInput';

/**
 * A multiline text box that grows with its text from one 44pt line, with no line cap, up to
 * `maxHeight`; past it the text scrolls inside by touch, the caret in view, with no indicator.
 * @expo/ui's native field where it keeps every behaviour, else React Native's.
 */
export function GrowingField(props: GrowingFieldProps) {
  const native = growingNativeOn();
  return native ? <NativeGrowingInput {...props} /> : <RnGrowingInput {...props} />;
}
