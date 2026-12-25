import { setViewerPersonTz } from '@ab/client-core';
import { act, render, screen } from '@testing-library/react-native';
import { setClockPref } from '@/core/lib/clock';
import { MessageMeta } from '@/inbox/messages/components/MessageMeta/MessageMeta';
import { inbound } from '@/inbox/shared/thread-fixtures';

// The bubble reads the viewer's zone, set to UTC here.

jest.mock('@ab/mobile-kit/lib/clock/device-clock', () => ({ deviceUses24: () => true }));
beforeEach(() => setViewerPersonTz('UTC'));
afterEach(() => {
  setClockPref('auto');
  setViewerPersonTz(null);
});

test('a bubble’s time follows «تنسيق الوقت»: 14:30, then 2:30 م', async () => {
  await render(<MessageMeta message={{ ...inbound, created_at: '2026-10-02T14:30:00Z' }} />);
  expect(screen.getByText('14:30')).toBeTruthy();
  await act(async () => setClockPref('12'));
  expect(screen.getByText('2:30 م')).toBeTruthy();
});
