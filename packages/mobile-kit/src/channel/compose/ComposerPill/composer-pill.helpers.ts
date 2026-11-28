import type { TextInputSelectionChangeEvent } from 'react-native';

export const forwardSelection =
  (onSelection: (selection: { start: number; end: number }) => void) =>
  (e: TextInputSelectionChangeEvent) =>
    onSelection(e.nativeEvent.selection);
