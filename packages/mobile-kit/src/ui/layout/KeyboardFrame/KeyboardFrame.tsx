import { KeyboardAvoidingView } from 'react-native-keyboard-controller';
import type { KeyboardFrameProps } from './KeyboardFrame.types';
import { keyboardAvoidProps } from './keyboard-frame.helpers';
import { useKeyboardFrame } from './use-keyboard-frame';

export function KeyboardFrame(props: KeyboardFrameProps) {
  const { children, style, inScreen, testID, top } = useKeyboardFrame(props);
  return (
    <KeyboardAvoidingView testID={testID} style={style} {...keyboardAvoidProps(inScreen ? top : 0)}>
      {children}
    </KeyboardAvoidingView>
  );
}
