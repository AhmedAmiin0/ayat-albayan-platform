/**
 * How a frame keeps its bottom (a composer, a form's last field) above the keyboard, on both
 * platforms. The library's KeyboardAvoidingView follows the keyboard frame by frame (React Native's
 * own padded only after Android's keyboardDidShow) and pads by `y + height + offset − keyboardTop`,
 * where y is the frame's place in its parent and keyboardTop is in window points, so `windowTop`
 * must be how far that parent starts below the window's top. Android draws edge to edge: the window
 * is not resized. 'padding' only adds bottom padding: with the keyboard closed nothing moves.
 */
export function keyboardAvoidProps(windowTop: number) {
  return { behavior: 'padding', keyboardVerticalOffset: windowTop } as const;
}
