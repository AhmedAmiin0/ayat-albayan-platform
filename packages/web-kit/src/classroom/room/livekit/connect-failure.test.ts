import { describe, expect, it } from 'vitest';
import { t } from '@ab/web-kit/lib/i18n/i18n';
import { connectFailureText, isInsecureRoomUrl, type ConnectFailure } from './connect-failure';

const E = t.classroom.error;
const words = (error: unknown, over: Partial<ConnectFailure> = {}) =>
  connectFailureText({
    ...{ url: 'wss://lk', error, pageProtocol: 'https:', side: 'staff', online: true },
    ...over,
  });

describe('connectFailureText', () => {
  it('ws:// on an https page is the server config (mixed content), whatever the error', () => {
    expect(isInsecureRoomUrl('ws://lk.example:7880', 'https:')).toBe(true);
    expect(isInsecureRoomUrl('wss://lk.example', 'https:')).toBe(false);
    expect(isInsecureRoomUrl('ws://localhost:7880', 'http:')).toBe(false);
    expect(words(new Error('x'), { url: 'ws://lk' })).toBe(E.insecure_url);
  });

  it('an unreachable server says so; anything else stays the generic retry line', () => {
    expect(words({ reasonName: 'ServerUnreachable' })).toBe(E.server_unreachable);
    expect(words({ reasonName: 'Timeout' })).toBe(E.server_unreachable);
    expect(words({ reasonName: 'NotAllowed' })).toBe(E.connect_failed);
    expect(words(null)).toBe(E.connect_failed);
  });

  it('words Agora’s own codes the same way; its join has no address to blame', () => {
    const wordsOf = (reasonName: string) => words({ reasonName }, { url: '' });
    const unreachable = ['CAN_NOT_GET_GATEWAY_SERVER', 'NETWORK_TIMEOUT', 'WS_ABORT', 'ICE_FAILED'];
    expect(unreachable.map(wordsOf)).toEqual(unreachable.map(() => E.server_unreachable));
    expect(wordsOf('UID_CONFLICT')).toBe(E.connect_failed);
    expect(wordsOf('INVALID_PARAMS')).toBe(E.connect_failed);
  });

  it.each([
    { side: 'staff', online: true, text: E.engine_load },
    { side: 'staff', online: false, text: E.engine_load_offline },
    { side: 'family', online: true, text: E.engine_load_family },
    { side: 'family', online: false, text: E.engine_load_offline_family },
  ] as const)('a call SDK that did not load: $side, online $online', ({ side, online, text }) => {
    expect(words({ reasonName: 'EngineLoad' }, { side, online })).toBe(text);
  });
});
