/**
 * How a frame keeps its bottom (a composer, a form's last field) above the keyboard, on both
 * platforms. The library's KeyboardAvoidingView follows the keyboard frame by frame and pads by
 * `y + height + offset − keyboardTop` in window points. A frame inside a screen reads its own place
 * in the window natively (`automaticOffset`): its parent's place was guessed as the top safe area,
 * and on an Android phone drawn edge to edge the reply box and the note's save button then stayed
 * under the keyboard. A route's or a Modal's root starts at its window's top and keeps its layout
 * place. 'padding' only adds bottom padding: with the keyboard closed nothing moves.
 */
export function keyboardAvoidProps(inScreen: boolean) {
  return inScreen
    ? ({ behavior: 'padding', automaticOffset: true, keyboardVerticalOffset: 0 } as const)
    : ({ behavior: 'padding', keyboardVerticalOffset: 0 } as const);
}
