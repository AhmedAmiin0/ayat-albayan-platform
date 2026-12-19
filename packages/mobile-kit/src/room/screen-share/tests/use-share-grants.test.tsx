import { act, renderHook } from '@testing-library/react-native';
import { Platform } from 'react-native';
import { t } from '../../../lib/i18n/i18n';
import { usePhoneScreenShare } from '../use-phone-screen-share';
import { asked, shareInput, tile } from './share-kit';

const P = t.classroom.phoneShare;
const ME = tile({ identity: 'me', local: true, role: 'teacher' });
const SARA = tile({ identity: 'guest-1', name: 'سارة' });

beforeEach(() => jest.replaceProperty(Platform, 'OS', 'android'));

const withSara = (over = {}) => {
  const kit = shareInput(over);
  kit.input.snap = { ...kit.input.snap, tiles: [ME, SARA] };
  return kit;
};

test('a guest’s request reaches the teacher by name; «سماح» grants it once', async () => {
  const { input, deliver } = withSara();
  const { result } = await renderHook(() => usePhoneScreenShare(input));
  await act(() => deliver(asked('guest-1')));
  expect(result.current.grants.asks).toEqual([{ identity: 'guest-1', name: 'سارة' }]);
  await act(() => result.current.grants.allow('guest-1'));
  expect(input.grant).toHaveBeenCalledWith({ identity: 'guest-1', allow: true });
  expect(result.current.grants.asks).toEqual([]);
});

test('«ليس الآن» tells everyone and clears the request', async () => {
  const { input, deliver, client } = withSara();
  const { result } = await renderHook(() => usePhoneScreenShare(input));
  await act(() => deliver(asked('guest-1')));
  await act(() => result.current.grants.notNow('guest-1'));
  const sent = new TextDecoder().decode(client.sendData.mock.calls[0]?.[0]);
  expect(JSON.parse(sent)).toEqual({ t: 'deny', who: 'guest-1', what: 'screen' });
  expect(result.current.grants.asks).toEqual([]);
});

test('the teacher stops a family member’s share; a refusal is said', async () => {
  const { input } = withSara();
  input.snap = { ...input.snap, tiles: [ME, SARA, { ...SARA, key: 's', screen: true }] };
  input.grant = jest.fn(() => Promise.reject(new Error('down')));
  const { result } = await renderHook(() => usePhoneScreenShare(input));
  expect(result.current.grants.sharers).toEqual([{ identity: 'guest-1', name: 'سارة' }]);
  await act(() => result.current.grants.revoke('guest-1'));
  expect(input.grant).toHaveBeenCalledWith({ identity: 'guest-1', allow: false });
  expect(result.current.grants.error).toBeTruthy();
});

test('no grant (the family app, a meeting) or the switch off: no requests are shown', async () => {
  const none = withSara({ grant: null });
  const view = await renderHook(() => usePhoneScreenShare(none.input));
  await act(() => none.deliver(asked('guest-1')));
  expect(view.result.current.grants.asks).toEqual([]);
  const off = withSara({ options: { enabled: false } });
  const offView = await renderHook(() => usePhoneScreenShare(off.input));
  await act(() => off.deliver(asked('guest-1')));
  expect(offView.result.current.grants.asks).toEqual([]);
  expect(P.asks).toContain('{name}');
});
