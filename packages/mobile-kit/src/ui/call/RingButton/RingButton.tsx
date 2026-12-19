import { View } from 'react-native';
import { space } from '../../../theme';
import { Note } from '../../feedback/Note';
import { Button } from '../../primitives/Button';
import { PhoneIcon } from '../call-icons';
import type { RingButtonProps } from './RingButton.types';
import { ringButtonWords } from './ring-button.helpers';

/**
 * Ring the other side of a lesson (docs/79 §2): the server decides whether it shows and whether it
 * may ring; «ringing» and the spent day stay visible but off, with the rings left or the limit.
 */
export function RingButton(props: RingButtonProps) {
  const { label, spoken, status, hint } = ringButtonWords(props);
  if (!props.view.show) return null;
  return (
    <View style={{ gap: space[1] }}>
      <Button
        label={label}
        variant="secondary"
        accessibilityLabel={spoken}
        disabled={!props.view.enabled}
        busy={props.pending}
        icon={(ink) => <PhoneIcon color={ink} />}
        onPress={props.onPress}
      />
      {status ? (
        <View testID="ring-status">
          <Note>{status}</Note>
        </View>
      ) : null}
      {hint ? (
        <View testID="ring-hint">
          <Note>{hint}</Note>
        </View>
      ) : null}
    </View>
  );
}
