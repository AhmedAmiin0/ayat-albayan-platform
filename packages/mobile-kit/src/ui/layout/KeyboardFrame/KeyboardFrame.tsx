import { KeyboardAvoidingView } from 'react-native-keyboard-controller';
import type { KeyboardFrameProps } from './KeyboardFrame.types';
import { keyboardAvoidProps } from './keyboard-avoid';

export function KeyboardFrame({
  children,
  style,
  inScreen = true,
  testID = 'keyboard-frame',
}: KeyboardFrameProps) {
  const avoid = keyboardAvoidProps(inScreen);
  return (
    <KeyboardAvoidingView testID={testID} style={style} {...avoid}>
      {children}
    </KeyboardAvoidingView>
  );
}
