import { Button, EmptyState, Screen, t } from '@ab/mobile-kit';
import type { RoomNotOpenProps } from './RoomNotOpen.types';

/** A good link whose room is closed now: when it opens, and the way home. */
export function RoomNotOpen({ text, onHome, onRetry }: RoomNotOpenProps) {
  return (
    <Screen>
      <EmptyState title={text} />
      {onRetry ? <Button variant="primary" label={t.mobile.retry} onPress={onRetry} /> : null}
      <Button variant="secondary" label={t.appLinks.home} onPress={onHome} />
    </Screen>
  );
}
