import { PermissionsAndroid, Platform } from 'react-native';
import type { LiveKitNative } from './livekit-native';
import { nativeMedia, openPreview } from './native-media';

const os = (name: 'ios' | 'android') =>
  Object.defineProperty(Platform, 'OS', { get: () => name, configurable: true });
const P = PermissionsAndroid.PERMISSIONS;

test('iOS: granted here, the system asks inside getUserMedia', async () => {
  os('ios');
  expect(await nativeMedia().check()).toEqual({ mic: 'granted', cam: 'granted' });
  expect(await nativeMedia().ask()).toEqual({ mic: 'granted', cam: 'granted' });
});

test.each([
  ['android', true],
  ['ios', false],
] as const)('on %s a check can tell a refusal: %s', (name, tells) => {
  os(name);
  expect(nativeMedia().tellsRefusal).toBe(tells);
});

test('Android: check both, then one requestMultiple', async () => {
  os('android');
  jest.spyOn(PermissionsAndroid, 'check').mockImplementation(async (p) => p === P.RECORD_AUDIO);
  expect(await nativeMedia().check()).toEqual({ mic: 'granted', cam: 'denied' });
  jest.spyOn(PermissionsAndroid, 'requestMultiple').mockResolvedValue({
    [P.RECORD_AUDIO]: 'granted',
    [P.CAMERA]: 'never_ask_again',
  } as Awaited<ReturnType<typeof PermissionsAndroid.requestMultiple>>);
  expect(await nativeMedia().ask()).toEqual({ mic: 'granted', cam: 'blocked' });
});

const lkWith = (create: () => Promise<unknown>) =>
  ({ lk: { createLocalVideoTrack: create } }) as unknown as LiveKitNative;

test('the preview: the stream url and a stop; none when the camera cannot open', async () => {
  const stop = jest.fn();
  const cam = await openPreview(
    lkWith(async () => ({ mediaStream: { toURL: () => 'stream-1' }, stop })),
  );
  if (!cam || cam === 'refused') throw new Error('no camera');
  expect(cam.streamUrl).toBe('stream-1');
  cam.stop();
  expect(stop).toHaveBeenCalled();
  expect(await openPreview(lkWith(async () => ({ mediaStream: undefined, stop })))).toBeNull();
  expect(await openPreview(lkWith(async () => Promise.reject(new Error('busy'))))).toBeNull();
});

test('the preview on an iPhone that refuses the camera: told apart from one that did not start', async () => {
  const refusal = Object.assign(new Error('Permission denied.'), { name: 'SecurityError' });
  expect(await openPreview(lkWith(() => Promise.reject(refusal)))).toBe('refused');
});

test('the microphone alone: one Android question; iOS asks inside getUserMedia', async () => {
  os('android');
  const request = jest
    .spyOn(PermissionsAndroid, 'request')
    .mockResolvedValueOnce('never_ask_again')
    .mockResolvedValueOnce('denied');
  expect(await nativeMedia().askMic()).toBe('blocked');
  expect(await nativeMedia().askMic()).toBe('denied');
  expect(request).toHaveBeenCalledWith(P.RECORD_AUDIO);
  os('ios');
  expect(await nativeMedia().askMic()).toBe('granted');
  expect(request).toHaveBeenCalledTimes(2);
});

test('the camera alone: one Android question, the microphone not in it', async () => {
  os('android');
  const request = jest.spyOn(PermissionsAndroid, 'request').mockResolvedValueOnce('granted');
  request.mockClear();
  expect(await nativeMedia().askCam()).toBe('granted');
  expect(request.mock.calls).toEqual([[P.CAMERA]]);
  os('ios');
  expect(await nativeMedia().askCam()).toBe('granted');
  expect(request).toHaveBeenCalledTimes(1);
});
