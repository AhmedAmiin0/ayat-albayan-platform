import { learnServerTime } from '@ab/client-core';
import { t } from '@ab/mobile-kit';
import { render, screen } from '@testing-library/react-native';
import { thread } from '@/inbox/shared/thread-fixtures';
import { ForwardRow } from './ForwardRow';

// The last inbound came 23 h before the phone's time but 25 h before the API's.
const DEVICE = Date.parse('2026-10-03T07:00:00.000Z');
const SERVER = 'Sat, 03 Oct 2026 09:00:00 GMT';
const row = { ...thread, last_inbound_at: '2026-10-02T08:00:00Z', try_after_window: false };
const closedNote = t.inbox.forward.skip.session_closed;

beforeEach(() => jest.useFakeTimers({ now: DEVICE, advanceTimers: true }));
afterEach(() => {
  learnServerTime(new Date(DEVICE).toUTCString(), DEVICE);
  jest.useRealTimers();
});

const show = () =>
  render(<ForwardRow thread={row} checked={false} disabled={false} onToggle={jest.fn()} />);

test('the 24 h window closes by the server clock, not the phone clock', async () => {
  learnServerTime(SERVER, DEVICE);
  await show();
  expect(screen.getAllByText(closedNote).length).toBeGreaterThan(0);
});

test('with no skew the same chat is still open', async () => {
  await show();
  expect(screen.queryByText(closedNote)).toBeNull();
});
