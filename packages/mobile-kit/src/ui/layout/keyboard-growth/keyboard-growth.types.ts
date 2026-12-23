/** The height the keyboard began to open with, and what it has grown by since. */
export interface KeyboardGrowth {
  start: number;
  by: number;
}

/** One keyboard event of the library, in window points. */
export interface KeyboardSeen {
  name: 'keyboardWillShow' | 'keyboardDidShow' | 'keyboardDidHide';
  height: number;
}
