import { View } from 'react-native';
import { t } from '../../../lib/i18n/i18n';
import { Button } from '../../../ui';
import { space } from '../../../theme';
import { BoardIcon } from '../../live/room-icons';
import type { BoardShareButtonProps } from './BoardShareButton.types';

/**
 * The staff's button that opens the board for everyone. It sits in its own row over the round
 * controls, as the mushaf's share does, until the room's share sheet holds both; once the board
 * is open it goes, and the board's own tools close it.
 */
export function BoardShareButton({ phone }: BoardShareButtonProps) {
  if (!phone.canOpen || phone.shown) return null;
  return (
    <View style={{ paddingHorizontal: space[3], paddingTop: space[2] }}>
      <Button
        label={t.classroom.board.shareOn}
        variant="secondary"
        onPress={() => phone.board.store.setOpen(true)}
        icon={(ink) => <BoardIcon color={ink} />}
      />
    </View>
  );
}
