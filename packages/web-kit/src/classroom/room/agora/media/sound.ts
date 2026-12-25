import { resumeAudioContext } from 'agora-rtc-sdk-ng/esm';
import { onSoundRefused } from '@ab/web-kit/classroom/room/agora/sdk';
import type { Sound } from './media.types';

export function createSound(changed: () => void): Sound {
  let allowed = true;
  const say = (next: boolean) => {
    allowed = next;
    changed();
  };
  const stop = onSoundRefused(() => say(false));
  return {
    isAllowed: () => allowed,
    // Nothing is awaited before it: the browser asks for the tap's own tick. The SDK plays each
    // sound element again and rejects as the browser does.
    play: () => resumeAudioContext().then(() => say(true)),
    stop,
  };
}
