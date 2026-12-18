import { EMPTY_SNAPSHOT } from '../model/room-types';
import { screenInput } from './screen-input';

const client = { setScreenShare: jest.fn(), sendData: jest.fn(), onData: jest.fn() };
const session = (joined: { role: 'teacher'; meet?: boolean } | null) =>
  ({ client, snap: EMPTY_SNAPSHOT, joined }) as unknown as Parameters<typeof screenInput>[0];

test('the switch off and no grant by default; the join decides role and Meet', () => {
  const none = screenInput(session(null), undefined, null);
  expect(none).toMatchObject({ options: { enabled: false }, grant: null });
  expect(none.join).toEqual({ role: null, meet: false });
  const meet = screenInput(session({ role: 'teacher', meet: true }), { enabled: true }, null);
  expect(meet.join).toEqual({ role: 'teacher', meet: true });
});

test('a host with a share grant answers the requests', () => {
  const share = jest.fn();
  const host = { mute: jest.fn(), muteAll: jest.fn(), remove: jest.fn(), end: jest.fn(), share };
  expect(screenInput(session({ role: 'teacher' }), { enabled: true }, host).grant).toBe(share);
});
