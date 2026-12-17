import { View } from 'react-native';
import { Button } from '../../../../ui';
import { space } from '../../../../theme';
import { BookIcon } from '../../../live/room-icons';
import type { MushafShareButtonProps } from './MushafShareButton.types';
import { useMushafShareButton } from './use-mushaf-share-button';

/**
 * The leader's «share the mushaf» toggle, in its own row over the round controls (a sixth round
 * button would not fit a 360 pt phone); nobody else gets it, and never in a Meet lesson.
 */
export function MushafShareButton(props: MushafShareButtonProps) {
  const share = useMushafShareButton(props);
  if (!props.room.canShare) return null;
  return (
    <View style={{ paddingHorizontal: space[3], paddingTop: space[2] }}>
      <Button
        label={share.label}
        variant={share.on ? 'primary' : 'secondary'}
        onPress={share.toggle}
        icon={(ink) => <BookIcon color={ink} />}
      />
    </View>
  );
}
