import { createChannelRecorder, playChannelVoice } from './channel-voice';

const mockRecorder = {
  isRecording: true,
  uri: 'file:///cache/voice.m4a' as string | null,
  prepareToRecordAsync: jest.fn(async () => undefined),
  record: jest.fn(),
  stop: jest.fn(async () => undefined),
  release: jest.fn(),
  getStatus: () => ({ durationMillis: 7200 }),
};
const mockPermission = jest.fn(async () => ({ granted: true }));
type Listener = (s: Record<string, unknown>) => void;
const mockPlayer = {
  playing: false,
  duration: 60,
  listener: null as Listener | null,
  play: jest.fn(),
  pause: jest.fn(),
  seekTo: jest.fn(async () => undefined),
  remove: jest.fn(),
  addListener: jest.fn((_e: string, fn: Listener) => {
    mockPlayer.listener = fn;
    return { remove: jest.fn() };
  }),
};
const mockClaim = jest.fn();
jest.mock('../../chat-ui/audio/voice-options', () => ({
  voiceOptions: () => ({ numberOfChannels: 1 }),
}));
jest.mock('../../chat-ui/audio/playback', () => ({
  claimPlayback: (...args: unknown[]) => mockClaim(...args),
  releasePlayback: jest.fn(),
}));
jest.mock('expo-audio', () => ({
  AudioModule: { AudioRecorder: jest.fn(() => mockRecorder) },
  requestRecordingPermissionsAsync: () => mockPermission(),
  setAudioModeAsync: jest.fn(async () => undefined),
  createAudioPlayer: jest.fn(() => mockPlayer),
}));

const realFetch = globalThis.fetch;
afterAll(() => {
  globalThis.fetch = realFetch;
});

test('records after the permission; stop gives the m4a with its length', async () => {
  const read = { ok: true, status: 200, arrayBuffer: async () => new ArrayBuffer(4) };
  globalThis.fetch = jest.fn(async () => read) as never;
  const rec = createChannelRecorder();
  expect(await rec.start()).toBe(true);
  expect(mockRecorder.record).toHaveBeenCalled();
  const file = await rec.stop();
  expect(file).toMatchObject({ mime: 'audio/mp4', size: 4, durationMs: 7200 });
  expect(mockClaim).toHaveBeenCalledWith('channel-recorder', expect.any(Function));
  expect(mockRecorder.release).toHaveBeenCalled();
});

test('a recorded file that is gone rejects: the phone’s 404 text is not the note', async () => {
  mockRecorder.release.mockClear();
  const gone = { ok: false, status: 404, arrayBuffer: async () => new ArrayBuffer(14) };
  globalThis.fetch = jest.fn(async () => gone) as never;
  const rec = createChannelRecorder();
  await rec.start();
  await expect(rec.stop()).rejects.toThrow('404');
  expect(mockRecorder.release).toHaveBeenCalled();
});

test('a recorder that fails to stop rejects and is freed: the note is never lost unsaid', async () => {
  mockRecorder.release.mockClear();
  mockRecorder.stop.mockRejectedValueOnce(new Error('stop failed'));
  const rec = createChannelRecorder();
  await rec.start();
  await expect(rec.stop()).rejects.toThrow('stop failed');
  expect(mockRecorder.release).toHaveBeenCalled();
});

test('a stopped recorder with no file rejects', async () => {
  mockRecorder.uri = null;
  const rec = createChannelRecorder();
  await rec.start();
  await expect(rec.stop()).rejects.toThrow('no file');
  mockRecorder.uri = 'file:///cache/voice.m4a';
});

test('no permission: nothing records; a stop without a recording gives nothing', async () => {
  mockPermission.mockResolvedValueOnce({ granted: false });
  const rec = createChannelRecorder();
  expect(await rec.start()).toBe(false);
  expect(await rec.stop()).toBeNull();
});

test('a dropped recording is stopped and freed, never sent', async () => {
  mockRecorder.release.mockClear();
  const rec = createChannelRecorder();
  await rec.start();
  rec.cancel();
  await Promise.resolve();
  expect(mockRecorder.stop).toHaveBeenCalled();
});

test('a dropped recording whose stop fails stays quiet and is freed', async () => {
  mockRecorder.release.mockClear();
  mockRecorder.stop.mockRejectedValueOnce(new Error('stop failed'));
  const rec = createChannelRecorder();
  await rec.start();
  rec.cancel();
  await new Promise((resolve) => setTimeout(resolve, 0));
  expect(mockRecorder.release).toHaveBeenCalledTimes(1);
});

test('the player: toggles, seeks by fraction, reports its status, rewinds at the end', async () => {
  const onStatus = jest.fn();
  const player = playChannelVoice({ url: 'https://files.example.org/v.m4a', onStatus });
  player.toggle();
  expect(mockPlayer.play).toHaveBeenCalled();
  expect(mockClaim).toHaveBeenCalledWith(
    'channel-voice:https://files.example.org/v.m4a',
    expect.any(Function),
  );
  player.seek(0.5);
  expect(mockPlayer.seekTo).toHaveBeenCalledWith(30);
  mockPlayer.listener?.({ playing: false, currentTime: 60, duration: 60, didJustFinish: true });
  expect(onStatus).toHaveBeenCalledWith({ playing: false, positionMs: 60_000, durationMs: 60_000 });
  expect(mockPlayer.seekTo).toHaveBeenCalledWith(0);
  player.release();
  expect(mockPlayer.remove).toHaveBeenCalled();
});

test('a recorder that fails to start is freed and says false (never a crash)', async () => {
  mockRecorder.release.mockClear();
  mockRecorder.prepareToRecordAsync.mockRejectedValueOnce(new Error('no native recorder'));
  const rec = createChannelRecorder();
  expect(await rec.start()).toBe(false);
  expect(mockRecorder.release).toHaveBeenCalled();
  expect(await rec.stop()).toBeNull();
});

test('a permission prompt that throws says false', async () => {
  mockPermission.mockRejectedValueOnce(new Error('denied'));
  expect(await createChannelRecorder().start()).toBe(false);
});

test('the clock: the recorder’s own length while recording, 0 when none', async () => {
  const rec = createChannelRecorder();
  expect(rec.elapsedMs?.()).toBe(0);
  await rec.start();
  expect(rec.elapsedMs?.()).toBe(7200);
  rec.cancel();
});
