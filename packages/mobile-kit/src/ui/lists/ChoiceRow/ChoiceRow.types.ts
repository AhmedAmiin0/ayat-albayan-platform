import type { ReactNode } from 'react';
import type { TextStyle, ViewStyle } from 'react-native';

export interface ChoiceRowProps {
  title: string;
  /** One quiet line under the title: why this choice, or how busy it is. */
  subtitle?: string | undefined;
  /** An avatar or a mark at the start edge; drawn only, never spoken. */
  leading?: ReactNode;
  /** A short word beside the title, such as «suggested». */
  tag?: string | undefined;
  selected: boolean;
  onPress: () => void;
  disabled?: boolean | undefined;
  testID?: string | undefined;
}

export interface ChoiceRowLook {
  selected: boolean;
  disabled: boolean;
  pressed: boolean;
}

export interface ChoiceRowView {
  disabled: boolean;
  /** The title, the tag and the second line in one spoken name. */
  label: string;
  row: (state: { pressed: boolean }) => ViewStyle;
  title: TextStyle;
  subtitle: TextStyle;
  tag: TextStyle;
  ring: ViewStyle;
  dot: ViewStyle;
}
