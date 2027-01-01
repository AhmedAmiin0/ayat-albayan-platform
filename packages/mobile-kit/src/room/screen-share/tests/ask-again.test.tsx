import { act, renderHook } from '@testing-library/react-native';
import { Platform } from 'react-native';
import { usePhoneScreenShare } from '../use-phone-screen-share';
import type { ScreenShareInput } from '../screen-share.types';
import { shareInput, tile } from './share-kit';

const ME = tile({ identity: 'guest-me', local: true, role: 'guest' });
const TEACHER = tile({ identity: 'teacher-1', role: 'teacher' });
const asGuest = { join: { role: 'guest', meet: false }, grant: null } as const;

beforeEach(() => jest.replaceProperty(Platform, 'OS', 'android'));

async function pendingGuest() {
  const { input, client } = shareInput(asGuest);
  const snap = { ...input.snap, tiles: [ME], shareAllowed: false };
  const view = await renderHook(
    (s: ScreenShareInput['snap']) => usePhoneScreenShare({ ...input, snap: s }),
    { initialProps: snap },
  );
  await act(() => view.result.current.own.request());
  return { view, client, snap };
}

test('asked before any teacher was there: the request goes again when one joins', async () => {
  const { view, client, snap } = await pendingGuest();
  expect(client.sendData).toHaveBeenCalledTimes(1);
  await view.rerender({ ...snap, tiles: [ME, TEACHER] });
  expect(client.sendData).toHaveBeenCalledTimes(2);
  expect(view.result.current.own.offer).toBe('pending');
});

test('the teacher’s room reloads (a new identity): the request goes again', async () => {
  const { view, client, snap } = await pendingGuest();
  await view.rerender({ ...snap, tiles: [ME, TEACHER] });
  await view.rerender({ ...snap, tiles: [ME, { ...TEACHER, identity: 'teacher-2' }] });
  expect(client.sendData).toHaveBeenCalledTimes(3);
});

test('a rejoin under a new identity starts with no request pending', async () => {
  const { view, snap } = await pendingGuest();
  await view.rerender({ ...snap, tiles: [{ ...ME, identity: 'guest-new' }] });
  expect(view.result.current.own.offer).toBe('request');
});

test('another guest joining sends nothing again', async () => {
  const { view, client, snap } = await pendingGuest();
  await view.rerender({ ...snap, tiles: [ME, tile({ identity: 'guest-2' })] });
  expect(client.sendData).toHaveBeenCalledTimes(1);
});
