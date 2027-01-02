import { Button, EmptyState, Screen, t } from '@ab/mobile-kit';
import type { RoomNotOpenProps } from './RoomNotOpen.types';

/** A good link pressed before its room opens: when it does, and the way home. */
export function RoomNotOpen({ text, onHome }: RoomNotOpenProps) {
  return (
    <Screen>
      <EmptyState title={text} />
      <Button variant="secondary" label={t.appLinks.home} onPress={onHome} />
    </Screen>
  );
}
