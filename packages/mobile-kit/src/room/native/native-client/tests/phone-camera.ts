import { NativeModules, PermissionsAndroid, Platform } from 'react-native';
import type * as RtcModule from '@livekit/react-native-webrtc';
import type * as ClientModule from 'livekit-client';

// Test-only: the real livekit-client over the real script of the WebRTC fork, on a phone whose
// native camera is a fake that keeps which side it opened and which of its tracks still run.

type Side = 'user' | 'environment';
interface Ask {
  video: { facingMode: Side };
}
type Opened = (streamId: string, tracks: readonly unknown[]) => void;
type Refused = (type: string, message: string) => void;

interface PhoneCamera {
  /** Each side the phone was asked to open, in order. */
  opened: Side[];
  /** The tracks whose camera still runs. */
  running: () => string[];
  /** The next `n` openings fail, as with a camera that cannot start. */
  failNext: (n: number) => void;
  /** Openings wait until `let` is called. */
  hold: () => () => void;
  /** A phone without a back camera opens its front one in its place. */
  frontOnly: () => void;
  /** The next question to share the screen waits for this answer. */
  screenBox: () => (answer: 'allowed' | 'refused') => void;
}

const SIZE = { width: 1280, height: 720 };

/** The phone's box that asks to share the screen. */
function screenBox() {
  const track = { id: 'screen', kind: 'video', enabled: true, readyState: 'live', remote: false };
  const box: { asked: () => Promise<unknown> } = {
    asked: () => Promise.reject(new Error('no box expected')),
  };
  const hold = () => {
    let answer: (given: 'allowed' | 'refused') => void = () => undefined;
    const given = new Promise<unknown>((yes, no) => {
      const answers = {
        allowed: () => yes({ streamId: 'screen', track: { ...track, settings: SIZE } }),
        refused: () => no(new Error('NotAllowedError')),
      };
      answer = (which) => answers[which]();
    });
    box.asked = () => given;
    return answer;
  };
  return { asked: () => box.asked(), hold };
}

function nativeCamera() {
  const opened: Side[] = [];
  const running = new Map<string, boolean>();
  const sides = new Map<string, Side>();
  const state = { fails: 0, front: false, gate: Promise.resolve() };
  const screen = screenBox();
  const settings = (id: string) => ({ ...SIZE, facingMode: sides.get(id) });
  const open = async ({ video }: Ask, ok: Opened, no: Refused) => {
    opened.push(video.facingMode);
    const at = opened.length;
    await state.gate;
    if (state.fails > 0) {
      state.fails -= 1;
      no('Error', 'the camera cannot start');
      return;
    }
    const id = `t${at}`;
    sides.set(id, state.front ? 'user' : video.facingMode);
    running.set(id, true);
    const track = { id, kind: 'video', enabled: true, readyState: 'live', remote: false };
    ok(`s${at}`, [{ ...track, settings: settings(id) }]);
  };
  const native = {
    getUserMedia: (ask: Ask, ok: Opened, no: Refused) => void open(ask, ok, no),
    getDisplayMedia: screen.asked,
    mediaStreamTrackApplyConstraints: (id: string) => Promise.resolve(settings(id)),
    mediaStreamTrackSetEnabled: (_pc: number, id: string, on: boolean) => running.set(id, on),
  };
  const camera: PhoneCamera = {
    opened,
    running: () => [...running].filter(([, on]) => on).map(([id]) => id),
    failNext: (n) => void (state.fails = n),
    hold: () => {
      let release: () => void = () => undefined;
      state.gate = new Promise((done) => (release = done));
      return release;
    },
    frontOnly: () => void (state.front = true),
    screenBox: screen.hold,
  };
  return { native, camera };
}

// The WebRTC script keeps the native module it loaded with, so each phone is put behind one door.
const phone: { native: Record<string, unknown> } = { native: {} };
const door = new Proxy(phone.native, {
  get: (_, key) => phone.native[String(key)] ?? (() => undefined),
});

/** The two packages over a fresh fake camera; loaded late, as they read the native module first. */
export function phoneWithCamera() {
  const { native, camera } = nativeCamera();
  phone.native = native;
  Object.assign(NativeModules, { WebRTCModule: door });
  jest.replaceProperty(Platform, 'OS', 'android');
  jest.spyOn(PermissionsAndroid, 'request').mockResolvedValue('granted');
  jest.requireActual<typeof RtcModule>('@livekit/react-native-webrtc').registerGlobals();
  return { lk: jest.requireActual<typeof ClientModule>('livekit-client'), camera };
}
