import { KeyboardAvoidingView } from 'react-native-keyboard-controller';
import type { KeyboardFrameProps } from './KeyboardFrame.types';
import { useKeyboardFrame } from './use-keyboard-frame';

export function KeyboardFrame(props: KeyboardFrameProps) {
  const { children, style, inScreen = true, testID = 'keyboard-frame' } = props;
  const avoid = useKeyboardFrame(inScreen);
  return (
    <KeyboardAvoidingView testID={testID} style={style} {...avoid}>
      {children}
    </KeyboardAvoidingView>
  );
}
