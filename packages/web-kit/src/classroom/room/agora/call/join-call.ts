import type { MediaFailure } from '@ab/web-kit/classroom/room/components/room-types';
import { refused } from '@ab/web-kit/classroom/room/engine';
import type { Life } from '@ab/web-kit/classroom/room/agora/life';
import { agoraCodeOf } from '@ab/web-kit/classroom/room/agora/sdk';
import type { Call, JoinOptions } from './call.types';

/** A join that failed for a reason the api knows is a status; any other is Agora's own code. */
async function toldOrThrow(life: Life, error: unknown): Promise<void> {
  if (life.isOver() || (await life.explain())) return;
  throw refused(agoraCodeOf(error) || 'JoinFailed', error);
}

/** A quarter of the camera's own picture, for rooms of five or more and for a weak network. */
const SMALL_PICTURE = { width: 320, height: 240, framerate: 15, bitrate: 140 };

/** Enters the channel; a room that moved or ended meanwhile is a status, not an error. */
async function enter({ client, life }: Call, { seat, token }: JoinOptions): Promise<void> {
  const { app_id, uid } = seat.agora;
  try {
    // Set before joining; a browser that cannot send two sizes sends one.
    client.setLowStreamParameter(SMALL_PICTURE);
    await client.enableDualStream().catch(() => undefined);
    if (!life.isOver()) await client.join(app_id, seat.room, token, uid);
  } catch (error) {
    await toldOrThrow(life, error);
  }
  // Left while it was joining, just too late to stop it.
  if (life.isOver()) await client.leave();
}

export async function joinCall(call: Call, options: JoinOptions): Promise<MediaFailure[]> {
  void call.directory.refresh();
  await enter(call, options);
  if (call.life.isOver()) return [];
  // Connected before the devices start: a mic or camera prompt must not hold back the data
  // channel, or a page a leader pushes on our arrival would find no listener.
  call.life.connected();
  call.client.enableAudioVolumeIndicator();
  return call.media.start(options.media);
}
