import type { ViewStyle } from 'react-native';

export interface RoleActionsProps {
  /** The draft differs from the saved grants. */
  dirty: boolean;
  saving: boolean;
  error: string | undefined;
  /** What the last write did, until the next change. */
  notice: string | undefined;
  onSave: () => void;
}

export interface RoleActionsView {
  /** On the screen's ground with a rule above, padded clear of the floating tab bar. */
  bar: ViewStyle;
}
