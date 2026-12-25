import type { IAgoraRTCClient } from 'agora-rtc-sdk-ng/esm';
import { z } from 'zod';

type SendStream = (this: unknown, message: Uint8Array, retry: boolean) => Promise<void>;

/** The SDK's client has the method, but its public types do not (docs/81 §7). */
const streamPort = z.object({
  sendStreamMessage: z.custom<SendStream>((method) => typeof method === 'function'),
});

/** Sends one packet to the channel; rejects in a build of the SDK without the method. */
export async function sendStream(client: IAgoraRTCClient, packet: Uint8Array): Promise<void> {
  const port = streamPort.safeParse(client);
  if (!port.success) throw new Error('data_stream_missing');
  await port.data.sendStreamMessage.call(client, packet, true);
}
