import { createClient, type IAgoraRTCClient } from 'agora-rtc-sdk-ng/esm';
import { AS_HOST } from '@ab/web-kit/classroom/room/agora/sdk';
import { renewTokens } from '@ab/web-kit/classroom/room/agora/seat';
import type { ScreenClientOptions } from './share.types';

/** The second client: joins with a token of its own and shows one picture. */
export async function openScreenClient(options: ScreenClientOptions): Promise<IAgoraRTCClient> {
  const { seat, kind, track, grant, refused, named, dropped } = options;
  const { token, uid } = await grant(kind);
  named(uid);
  const client = createClient(AS_HOST);
  try {
    await client.join(seat.agora.app_id, seat.room, token, uid);
    await client.publish(track);
  } catch (error) {
    await client.leave().catch(() => undefined);
    throw error;
  }
  renewTokens(client, { token: async () => (await grant(kind)).token, refused });
  client.on('connection-state-change', (state) => {
    if (state === 'DISCONNECTED') dropped();
  });
  return client;
}
