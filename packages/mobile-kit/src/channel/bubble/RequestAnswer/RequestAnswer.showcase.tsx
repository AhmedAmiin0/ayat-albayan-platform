import { View } from 'react-native';
import { space, useTheme } from '../../../theme';
import { RequestAnswer } from './RequestAnswer';

const noop = () => undefined;

/**
 * The current scheme (flip the device to dark) and an LTR row: the two 48pt answers, and the
 * same waiting while an answer is on its way. The confirm and note steps open on press.
 */
export function RequestAnswerShowcase() {
  const { color } = useTheme();
  return (
    <View style={{ gap: space[3], padding: space[4], backgroundColor: color.margin }}>
      <RequestAnswer onAccept={noop} onDecline={noop} />
      <RequestAnswer onAccept={noop} onDecline={noop} pending />
      <View testID="showcase-ltr" style={{ direction: 'ltr' }}>
        <RequestAnswer onAccept={noop} onDecline={noop} />
      </View>
    </View>
  );
}
