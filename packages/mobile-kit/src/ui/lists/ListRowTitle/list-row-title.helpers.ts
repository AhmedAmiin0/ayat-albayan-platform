import type { PressableStateCallbackType, ViewStyle } from 'react-native';

/** The linked header dims while pressed, like the rest of the kit's links. */
export const linkPressStyle = ({ pressed }: PressableStateCallbackType): ViewStyle => ({
  alignSelf: 'stretch',
  opacity: pressed ? 0.6 : 1,
});
