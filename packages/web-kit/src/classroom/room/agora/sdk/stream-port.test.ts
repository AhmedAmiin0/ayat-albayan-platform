import type { IAgoraRTCClient } from 'agora-rtc-sdk-ng/esm';
import { describe, expect, it, vi } from 'vitest';
import { FakeRtc } from '@ab/web-kit/classroom/room/agora/testing/fake-rtc';
import { sendStream } from './stream-port';

const packet = new Uint8Array([1, 2, 3]);
const asClient = (client: object) => client as unknown as IAgoraRTCClient;

describe('the SDK’s data stream, missing from its public types', () => {
  it('sends on the client itself, asking Agora to try again', async () => {
    const client = new FakeRtc();
    await sendStream(asClient(client), packet);
    expect(client.sendStreamMessage).toHaveBeenCalledExactlyOnceWith(packet, true);
    expect(client.sendStreamMessage.mock.contexts[0]).toBe(client);
  });

  it('rejects, and does not throw, when a later SDK has none', async () => {
    const sent = sendStream(asClient({ sendStreamMessage: 'gone' }), packet);
    await expect(sent).rejects.toThrow('data_stream_missing');
  });

  it('passes on the SDK’s own refusal', async () => {
    const sendStreamMessage = vi.fn(() => Promise.reject(new Error('INVALID_OPERATION')));
    await expect(sendStream(asClient({ sendStreamMessage }), packet)).rejects.toThrow(
      'INVALID_OPERATION',
    );
  });
});
