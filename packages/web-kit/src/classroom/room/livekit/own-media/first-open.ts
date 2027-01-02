import type { CreateLocalTracksOptions, LocalTrack, Room } from 'livekit-client';
import type { MediaDevice } from '@ab/web-kit/classroom/room/components/room-types';
import type { FirstOpen, Opening } from './own-media.types';

type Wish = true | { deviceId: string };

const ASKS = {
  mic: (audio) => ({ audio }),
  cam: (video) => ({ video }),
} satisfies Record<MediaDevice, (wish: Wish) => CreateLocalTracksOptions>;

/**
 * Opens a device the room has not had yet. livekit-client's own press does it in one go, and keeps
 * a device allowed after the room is over on for 15 s more, its light with it. In its two public
 * steps, a device nobody wants any more by the time the browser answers is let go at once.
 */
export function firstOpen(
  { localParticipant: me }: Pick<Room, 'localParticipant'>,
  isWanted: (device: MediaDevice) => boolean,
  over: AbortSignal,
): FirstOpen {
  const asking = new Map<MediaDevice, Promise<void>>();

  const bring = async (tracks: readonly LocalTrack[]) => {
    const letGo = () => tracks.forEach((track) => track.stop());
    over.addEventListener('abort', letGo, { once: true });
    try {
      await Promise.all(tracks.map((track) => me.publishTrack(track)));
    } catch (error) {
      letGo();
      throw error;
    }
  };
  const ask = async ({ device, deviceId }: Opening) => {
    const tracks = await me.createTracks(ASKS[device](deviceId ? { deviceId } : true));
    if (isWanted(device)) await bring(tracks);
    else tracks.forEach((track) => track.stop());
  };
  // Pressed off and on again while the question is up, it is still one question.
  return (opening) => {
    const { device } = opening;
    const answer = asking.get(device) ?? ask(opening).finally(() => asking.delete(device));
    asking.set(device, answer);
    return answer;
  };
}
