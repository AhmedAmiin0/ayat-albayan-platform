import { View } from 'react-native';
import { type ChatIconProps, IconLine } from '../IconLine';
import { mirrored } from '../mirrored';

/** Revealed behind a swiped bubble; mirrored in RTL. */
export const ReplyIcon = (p: ChatIconProps) => (
  <View style={mirrored()}>
    <IconLine {...p} d="M10 7 4 12l6 5M4 12h10a6 6 0 0 1 6 6" />
  </View>
);
