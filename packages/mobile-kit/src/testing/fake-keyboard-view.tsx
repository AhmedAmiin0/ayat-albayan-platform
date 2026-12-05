import { useState } from 'react';
import { type LayoutChangeEvent, type LayoutRectangle, View } from 'react-native';
import type { KeyboardAvoidingViewProps } from 'react-native-keyboard-controller';
import { useFakeKeyboardTop } from './use-fake-keyboard';

// Kept apart from keyboard-fake: the jest mock loads this view lazily, sometimes inside a test,
// where importing testing-library would register its cleanup hooks and fail.

/**
 * The library's 'padding' formula (KeyboardAvoidingView in react-native-keyboard-controller):
 * max(y + height − (screenHeight − keyboardHeight − offset), 0), where screenHeight −
 * keyboardHeight is the keyboard's top in window points and y is the frame's place in its parent.
 */
export function FakeKeyboardAvoidingView(props: KeyboardAvoidingViewProps) {
  const { keyboardVerticalOffset = 0, style, behavior, ...rest } = props;
  const top = useFakeKeyboardTop();
  const [frame, setFrame] = useState<LayoutRectangle | null>(null);
  const bottom = frame ? frame.y + frame.height + keyboardVerticalOffset : 0;
  const pads = top !== null && behavior === 'padding';
  const paddingBottom = pads ? Math.max(bottom - top, 0) : 0;
  const onLayout = (e: LayoutChangeEvent) => setFrame(e.nativeEvent.layout);
  return <View {...rest} onLayout={onLayout} style={[style, { paddingBottom }]} />;
}
