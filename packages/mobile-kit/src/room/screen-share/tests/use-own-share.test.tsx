import { act, renderHook } from '@testing-library/react-native';
import { Platform } from 'react-native';
import { t } from '../../../lib/i18n/i18n';
import { usePhoneScreenShare } from '../use-phone-screen-share';
import type { ScreenShareInput } from '../screen-share.types';
import { shareInput, tile } from './share-kit';

const P = t.classroom.phoneShare;
const ME_GUEST = [tile({ identity: 'guest-me', local: true, role: 'guest' })];
const asGuest = { join: { role: 'guest', meet: false }, grant: null } as const;

beforeEach(() => jest.replaceProperty(Platform, 'OS', 'android'));

test('a leader shares and stops the phone screen', async () => {
  const { input, client } = shareInput();
  const { result } = await renderHook(() => usePhoneScreenShare(input));
  expect(result.current.own.offer).toBe('share');
  await act(() => result.current.own.start());
  expect(client.setScreenShare).toHaveBeenCalledWith(true);
  await act(() => result.current.own.stop());
  expect(client.setScreenShare).toHaveBeenLastCalledWith(false);
});

test('the system dialog refused: the phone says sharing did not start', async () => {
  const { input, client } = shareInput();
  client.setScreenShare.mockResolvedValueOnce(false);
  const { result } = await renderHook(() => usePhoneScreenShare(input));
  await act(() => result.current.own.start());
  expect(result.current.own.failed).toBe(true);
});

test('iOS, the switch off or a Meet lesson hide the screen share', async () => {
  jest.replaceProperty(Platform, 'OS', 'ios');
  const ios = await renderHook(() => usePhoneScreenShare(shareInput().input));
  expect(ios.result.current.own.offer).toBeNull();
  jest.replaceProperty(Platform, 'OS', 'android');
  const off = shareInput({ options: { enabled: false } }).input;
  expect((await renderHook(() => usePhoneScreenShare(off))).result.current.own.offer).toBeNull();
  const meet = shareInput({ join: { role: 'teacher', meet: true } }).input;
  expect((await renderHook(() => usePhoneScreenShare(meet))).result.current.own.offer).toBeNull();
});

test('a guest sends one request, waits, then hears the grant', async () => {
  const { input, client } = shareInput(asGuest);
  const snap = { ...input.snap, tiles: ME_GUEST, shareAllowed: false };
  const view = await renderHook(
    (s: ScreenShareInput['snap']) => usePhoneScreenShare({ ...input, snap: s }),
    { initialProps: snap },
  );
  expect(view.result.current.own).toMatchObject({ offer: 'request', family: true });
  await act(() => view.result.current.own.request());
  expect(client.sendData).toHaveBeenCalledTimes(1);
  expect(view.result.current.own.offer).toBe('pending');
  await view.rerender({ ...snap, shareAllowed: true });
  expect(view.result.current.own).toMatchObject({ offer: 'share', notice: P.allowed });
  await act(() => view.result.current.own.dismiss());
  expect(view.result.current.own.notice).toBeNull();
});

test('a revoked share is stopped by the phone itself', async () => {
  const { input, client } = shareInput(asGuest);
  const snap = { ...input.snap, tiles: ME_GUEST, shareOn: true, shareAllowed: false };
  await renderHook(() => usePhoneScreenShare({ ...input, snap }));
  expect(client.setScreenShare).toHaveBeenCalledWith(false);
});

test('the grant line goes away by itself once the share starts', async () => {
  const { input } = shareInput(asGuest);
  const snap = { ...input.snap, tiles: ME_GUEST, shareAllowed: false };
  const view = await renderHook(
    (s: ScreenShareInput['snap']) => usePhoneScreenShare({ ...input, snap: s }),
    { initialProps: snap },
  );
  await act(() => view.result.current.own.request());
  await view.rerender({ ...snap, shareAllowed: true });
  expect(view.result.current.own.notice).toBe(P.allowed);
  await view.rerender({ ...snap, shareAllowed: true, shareOn: true });
  expect(view.result.current.own.notice).toBeNull();
  await view.rerender({ ...snap, shareAllowed: true, shareOn: false });
  expect(view.result.current.own.notice).toBeNull();
});
