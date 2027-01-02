import type { ThreadView } from '@ab/shared';
import { screen, within } from '@testing-library/react-native';
import { t, palette } from '@ab/mobile-kit';
import { renderWithQuery } from '@/test/query';
import { InboxScreen } from '@/inbox/screens/InboxScreen';
import { thread, uid } from '@/inbox/shared/thread-fixtures';
import { mockCall } from '@ab/testing/mock-call';

const mockApi = mockCall();
mockApi.answer('GET', '/chat-lists', []);
jest.mock('@ab/mobile-kit/lib/http/api', () => ({
  ...jest.requireActual('@ab/mobile-kit/lib/http/api'),
  call: (request: unknown) => mockApi.call(request),
}));
jest.mock('expo-router', () => ({
  ...jest
    .requireActual('@/inbox/leads/crm/contacts/testing/route-params')
    .screenRouterMock({ push: jest.fn() }),
}));

// Invented families: one subscribed, one due for renewal, and a lead (no ring).
const family = (phone: string, name: string, ring: ThreadView['ring']): ThreadView => ({
  ...thread,
  phone_e164: phone,
  display_name: name,
  guardian_id: uid(`g${phone.slice(-4)}`),
  lead_status: null,
  ring,
});

const rowOf = (name: string) => screen.getByRole('button', { name: new RegExp(name) });
const ringOf = (name: string) => within(rowOf(name)).getByTestId(/^avatar-ring-/);

test('the avatar ring: green subscribed, gray renewal, none for the rest; read as the hint', async () => {
  const items = [
    family('+966552147731', 'أم يوسف', 'subscribed'),
    family('+966552147732', 'أم ليان', 'renewal'),
    thread,
  ];
  mockApi.onRead(() => ({ items, total: 3, page: 1, pageSize: 25 }));
  await renderWithQuery(<InboxScreen />);
  await screen.findByText('هدى سالم');

  const green = ringOf('أم يوسف');
  expect(green.props.testID).toBe('avatar-ring-subscribed');
  expect(green.props.style).toMatchObject({
    borderWidth: 2,
    padding: 2,
    borderColor: palette.light.ok,
  });
  expect(rowOf('أم يوسف').props.accessibilityHint).toBe(t.inbox.ring.subscribed);

  const gray = ringOf('أم ليان');
  expect(gray.props.testID).toBe('avatar-ring-renewal');
  expect(gray.props.style).toMatchObject({ borderColor: palette.light.ruleInput });
  expect(rowOf('أم ليان').props.accessibilityHint).toBe(t.inbox.ring.renewal);

  const none = ringOf('هدى سالم');
  expect(none.props.testID).toBe('avatar-ring-none');
  expect(none.props.style).toMatchObject({ borderColor: 'transparent' });
  expect(rowOf('هدى سالم').props.accessibilityHint).toBeUndefined();
});
