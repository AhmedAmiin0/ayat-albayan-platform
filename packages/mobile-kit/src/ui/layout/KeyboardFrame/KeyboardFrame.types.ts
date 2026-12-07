import type { ReactNode } from 'react';
import type { StyleProp, ViewStyle } from 'react-native';

export interface KeyboardFrameProps {
  children: ReactNode;
  style?: StyleProp<ViewStyle>;
  /**
   * Directly inside <Screen>, whose body starts under the top safe area (the default). False for a
   * frame that starts at the window's top: a route's own root (login) or a Modal's root.
   */
  inScreen?: boolean;
  testID?: string;
}
