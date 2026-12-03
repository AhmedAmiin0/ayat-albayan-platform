// Test-only fakes for the calls provider (docs/28 PR 2): a fake WebRTC (no native module), the API
// routes answered from a table, and the rows /calls/active lists. No network, no hosted call.
import type { ActiveCallView, CallConfigView } from '@ab/shared';
import type { NativePeer, RtcDeps } from '@/inbox/thread/calls/rtc/media';
import type { MediaAnswer as MicAnswer } from '@ab/mobile-kit/room';

/** The inbound call that rings, and the outbound one this phone places. */
export const IN_ID = 'c0000000-0000-4000-8000-000000000011';
export const OUT_ID = 'c0000000-0000-4000-8000-000000000012';

export const ON: CallConfigView = {
  enabled: true,
  available: true,
  canCall: true,
  iceServers: [{ urls: ['stun:stun.example.org'] }],
};
export const OFF: CallConfigView = {
  enabled: false,
  available: true,
  canCall: true,
  iceServers: [],
};

export function ringing(over: Partial<ActiveCallView> = {}): ActiveCallView {
  return {
    ...{
      id: IN_ID,
      phone_e164: '+966501234567',
      direction: 'inbound',
      status: 'ringing',
      end_reason: null,
      display_name: 'أم سهيلة',
    },
    ...{
      staff_id: null,
      started_at: '2026-10-26T10:00:00Z',
      answered_at: null,
      ended_at: null,
      duration_seconds: null,
    },
    ...{ offer_sdp: 'v=0 their offer', answer_sdp: null },
    ...over,
  };
}

interface FakePeer extends NativePeer {
  setRemoteDescription: jest.Mock;
  close: jest.Mock;
}

function fakePeer(): FakePeer {
  const pc = {
    iceGatheringState: 'complete',
    connectionState: 'new',
    localDescription: null as { sdp: string } | null,
    remoteDescription: null as unknown,
    createOffer: () => Promise.resolve({ type: 'offer' as const, sdp: 'v=0 our offer' }),
    createAnswer: () => Promise.resolve({ type: 'answer' as const, sdp: 'v=0 our answer' }),
    setLocalDescription: (d: { sdp: string }) => {
      pc.localDescription = d;
      return Promise.resolve();
    },
    setRemoteDescription: jest.fn((d: unknown) => {
      pc.remoteDescription = d;
      return Promise.resolve();
    }),
    addTrack: () => undefined,
    addEventListener: () => undefined,
    removeEventListener: () => undefined,
    close: jest.fn(),
  };
  return pc;
}

/** A fake device: the mic track and its release, every peer made, and the mic prompt's answer. */
export function fakeRtc(askMic: () => Promise<MicAnswer> = () => Promise.resolve('granted')) {
  const track = { enabled: true, stop: jest.fn() };
  const release = jest.fn();
  const mic = { getAudioTracks: () => [track], getTracks: () => [track], release };
  const peers: FakePeer[] = [];
  const deps: RtcDeps = {
    createPeer: () => {
      const pc = fakePeer();
      peers.push(pc);
      return pc;
    },
    askMic,
    getMic: () => Promise.resolve(mic),
  };
  return { deps, track, release, peers };
}

/** A promise the test settles by hand (a request in flight, the open mic prompt). */
export function deferred<T>() {
  let resolve: (v: T) => void = () => undefined;
  const promise = new Promise<T>((r) => (resolve = r));
  return { promise, resolve };
}

type ActiveRows = ActiveCallView[] | (() => Promise<ActiveCallView[]>);
type Route = readonly [matches: (path: string) => boolean, answer: () => unknown];

const activeRows = (active: ActiveRows | undefined) =>
  typeof active === 'function' ? active() : (active ?? []);

/** apiFetch answers: config, active rows (a value or a per-call function), permission, lists. */
export function routes(input: {
  config: CallConfigView;
  active?: ActiveRows;
  permission?: string;
}) {
  const table: Route[] = [
    [(path) => path === '/calls/config', () => input.config],
    [(path) => path === '/calls/active', () => activeRows(input.active)],
    [
      (path) => path.startsWith('/calls/permission/'),
      () => ({ state: input.permission ?? 'granted', expires_at: null }),
    ],
    [(path) => path.startsWith('/calls'), () => []],
  ];
  return (path: string): Promise<unknown> => {
    const route = table.find(([matches]) => matches(path));
    return route
      ? Promise.resolve(route[1]())
      : Promise.reject(new Error(`unexpected GET ${path}`));
  };
}
