import type { LiveControls } from '../RoomLive.types';

/**
 * The camera's notice stands first when it answers the newest press. Otherwise the microphone's
 * does: not being heard is worse than not being seen.
 */
export function cardShown({ camOff, micOff }: Pick<LiveControls, 'camOff' | 'micOff'>) {
  const cam = camOff?.pressed || !micOff ? camOff : null;
  return { cam, mic: cam ? null : micOff };
}
