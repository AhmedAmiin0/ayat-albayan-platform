import type { RefObject } from 'react';
import type { Text } from 'react-native';
import type { SheetProps } from '../Sheet.types';

export interface SheetBodyProps extends Pick<
  SheetProps,
  'title' | 'scroll' | 'testID' | 'children'
> {
  /** The heading's node: the reader is moved to it when the sheet opens. */
  titleRef: RefObject<Text | null>;
}
