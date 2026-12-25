import { vi } from 'vitest';
import { FakeRtc } from './fake-rtc';
import { FakeTrack } from './fake-track';

const clients: FakeRtc[] = [];
let refuseSound: () => void = () => undefined;

const making = (kind: string) => vi.fn((_config?: unknown) => Promise.resolve(new FakeTrack(kind)));
const boardTrack = (_config?: unknown): FakeTrack => new FakeTrack('board');

/** What `vi.mock('agora-rtc-sdk-ng/esm')` answers with. */
export const sdkModule = {
  createClient: vi.fn((config?: unknown) => {
    const client = new FakeRtc(config);
    clients.push(client);
    return client;
  }),
  createMicrophoneAudioTrack: making('mic'),
  createCameraVideoTrack: making('camera'),
  createScreenVideoTrack: making('screen'),
  createCustomVideoTrack: vi.fn(boardTrack),
  RemoteStreamFallbackType: { LOW_STREAM: 1 },
  RemoteStreamType: { HIGH_STREAM: 0, LOW_STREAM: 1 },
  setLogLevel: vi.fn(),
  disableLogUpload: vi.fn(),
  setParameter: vi.fn(),
  resumeAudioContext: vi.fn(() => Promise.resolve([])),
  onAutoplayFailed: (listener: () => void) => {
    refuseSound = listener;
  },
};

const at = (index: number): FakeRtc => {
  const client = clients[index];
  if (!client) throw new Error(`the SDK made ${clients.length} clients`);
  return client;
};

/** The fake SDK from the test's side. */
export const sdk = {
  /** The room's own client. */
  main: () => at(0),
  /** The clients of the screens and boards shown, in order. */
  screen: (index = 0) => at(index + 1),
  clients: () => clients,
  /** The browser refuses to play a sound before a tap. */
  refusesSound: () => refuseSound(),
  reset: () => {
    clients.length = 0;
    vi.clearAllMocks();
  },
};

/** An error as the SDK throws it. */
export const sdkError = (code: string) => Object.assign(new Error(code), { code });
