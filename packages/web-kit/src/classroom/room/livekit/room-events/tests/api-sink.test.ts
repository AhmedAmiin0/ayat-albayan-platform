import { beforeEach, describe, expect, it, vi } from 'vitest';

const publicCall = vi.fn((_req: unknown) => Promise.resolve());
vi.mock('@ab/web-kit/lib/http/api', () => ({ publicCall }));

const JOIN = { room: 'lesson-9', token: 'not-a-jwt', role: 'guardian' } as const;
const flush = () => new Promise((done) => setTimeout(done, 0));

// Each test loads fresh modules: the switch is page-wide state that only startApp turns on.
const load = async () => ({
  events: await import('@ab/web-kit/classroom/room/livekit/room-events'),
  trace: await import('@ab/web-kit/classroom/room/livekit/room-events/room-events-switch'),
});

beforeEach(() => {
  vi.resetModules();
  publicCall.mockClear();
});

describe('the room trace sink', () => {
  it('sends nothing while the app has not enabled it, as in tests and stories', async () => {
    const { events } = await load();
    events.reportRoomEvent(JOIN, 'audio_blocked');
    await flush();
    expect(publicCall).not.toHaveBeenCalled();
  });

  it('sends each line to the API once the app enables it', async () => {
    const { events, trace } = await load();
    trace.enableRoomEvents();
    events.reportRoomEvent(JOIN, 'audio_blocked');
    await flush();
    expect(publicCall).toHaveBeenCalledOnce();
    expect(publicCall.mock.calls[0]?.[0]).toMatchObject({
      body: { event: 'audio_blocked', room: 'lesson-9', role: 'guardian' },
    });
  });

  it('an api older than this page refuses the new event: the line is dropped, nothing breaks', async () => {
    const uncaught = vi.fn();
    process.on('unhandledRejection', uncaught);
    const { events, trace } = await load();
    trace.enableRoomEvents();
    publicCall.mockRejectedValueOnce(Object.assign(new Error('bad_request'), { status: 400 }));
    expect(() => events.reportRoomEvent(JOIN, 'camera_lost', 'NotReadableError')).not.toThrow();
    await flush();
    await flush();
    expect(publicCall.mock.calls[0]?.[0]).toMatchObject({
      body: { event: 'camera_lost', reason: 'NotReadableError' },
    });
    expect(uncaught).not.toHaveBeenCalled();
    process.off('unhandledRejection', uncaught);
  });

  it('prefers a sink a test installs over the API', async () => {
    const { events, trace } = await load();
    const send = vi.fn(() => Promise.resolve());
    trace.enableRoomEvents();
    events.installRoomEvents(send);
    events.reportRoomEvent(JOIN, 'auto_retry');
    await flush();
    expect(send).toHaveBeenCalledOnce();
    expect(publicCall).not.toHaveBeenCalled();
  });
});
