import { expect, it, vi } from 'vitest';
import { warmRoomEngine } from '@ab/web-kit/classroom/room/engine';

const sdk = vi.hoisted(() => ({ loads: 0 }));

vi.mock('livekit-client', async () => {
  sdk.loads += 1;
  const { livekitClient } = await import('./livekit-client.fixture');
  return livekitClient(() => Promise.resolve());
});

it('fetches the call SDK with no room open', async () => {
  expect(sdk.loads).toBe(0);
  warmRoomEngine();
  await vi.waitFor(() => expect(sdk.loads).toBe(1));
});

it('throws nothing when the download fails: the join itself reports it', async () => {
  const tries = vi.fn();
  vi.doMock('livekit-client', () => {
    tries();
    throw new TypeError('Failed to fetch dynamically imported module');
  });
  vi.resetModules();
  const engine = await import('@ab/web-kit/classroom/room/engine');
  engine.warmRoomEngine();
  await vi.waitFor(() => expect(tries).toHaveBeenCalled());
  // Fails like the one before it, so that one has settled by then.
  await expect(import('@ab/web-kit/classroom/room/livekit/livekit-room')).rejects.toThrow();
  // A rejection nobody caught surfaces in this turn, and Vitest fails the run on it.
  await new Promise((done) => setTimeout(done));
});
