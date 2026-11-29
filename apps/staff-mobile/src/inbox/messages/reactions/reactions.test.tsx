import { act, fireEvent, screen, within } from '@testing-library/react-native';
import { t } from '@ab/mobile-kit';
import { emojiLabel } from './ReactionBar';
import { mockCall } from '@ab/testing/mock-call';
import { bar, chat, emojiOf, hold } from './reactions.testing';
import { ID, open, PATH, text } from './reactions.data';

const mockApi = mockCall();
jest.mock('@ab/mobile-kit/lib/http/api', () => ({
  ...jest.requireActual('@ab/mobile-kit/lib/http/api'),
  call: (request: unknown) => mockApi.call(request),
}));

beforeEach(() => {
  mockApi.reset('write');
  mockApi.onWrite(async ({ body }) => ({
    message: { ...text, reactions: { theirs: null, ours: emojiOf(body), ours_by: 'هبة' } },
    status: 'sent',
    error_code: null,
    error_text: null,
  }));
});

test('holding a bubble shows the six emoji and «+» (44pt, spoken names) over the message menu', async () => {
  await chat(text);
  await hold();
  const names = bar()
    .getAllByRole('button')
    .map((b) => b.props.accessibilityLabel);
  expect(names).toEqual([
    ...['👍', '❤️', '😂', '😮', '😢', '🙏'].map(emojiLabel),
    t.inbox.reactions.more,
  ]);
  expect(names[0]).toBe(t.inbox.reactions.withEmoji.replace('{name}', t.inbox.reactions.like));
  expect(screen.getByTestId('message-menu')).toBeTruthy();
});

test('a tap reacts once (optimistic pill), a tap on ours removes it', async () => {
  await chat(text);
  await hold();
  await fireEvent.press(bar().getByRole('button', { name: emojiLabel('👍') }));
  expect(mockApi.writes()).toHaveLength(1);
  expect(mockApi.writes()).toContainEqual({
    method: 'PUT',
    path: PATH,
    body: { emoji: '👍', clientRequestId: expect.any(String) },
  });
  expect(await screen.findByTestId(`reaction-pill-${ID}`)).toBeTruthy();
  expect(screen.queryByTestId('reaction-bar')).toBeNull();
  await hold();
  expect(
    bar().getByRole('button', { name: emojiLabel('👍') }).props.accessibilityState,
  ).toMatchObject({ selected: true });
  await fireEvent.press(bar().getByRole('button', { name: emojiLabel('👍') }));
  expect(mockApi.writes().at(-1)).toEqual({
    method: 'PUT',
    path: PATH,
    body: { emoji: null, clientRequestId: expect.any(String) },
  });
  expect(mockApi.writes()).toHaveLength(2);
});

test('«+» opens the emoji sheet; a pick reacts with it', async () => {
  jest.useFakeTimers();
  await chat(text);
  await hold();
  await fireEvent.press(bar().getByRole('button', { name: t.inbox.reactions.more }));
  await act(async () => jest.runOnlyPendingTimers());
  jest.useRealTimers();
  await fireEvent.press(
    within(screen.getByTestId('emoji-sheet')).getAllByRole('button')[0] ??
      screen.getByTestId('emoji-sheet'),
  );
  expect(mockApi.writes()).toContainEqual({
    method: 'PUT',
    path: PATH,
    body: { emoji: expect.any(String), clientRequestId: expect.any(String) },
  });
});

test('a screen reader reaches the row without the long press («تفاعل» action)', async () => {
  await chat(text);
  const body = screen.getByText('السلام عليكم');
  expect(body.props.accessibilityActions).toContainEqual({
    name: 'react',
    label: t.inbox.reactions.react,
  });
  await fireEvent(body, 'accessibilityAction', { nativeEvent: { actionName: 'react' } });
  expect(screen.getByTestId('reaction-bar')).toBeTruthy();
});

test.each([
  ['the line cannot react (the CRM line)', text, { ...open, reactable: false }],
  ['the window is closed', text, { ...open, last_inbound_at: '2026-01-01T00:00:00Z' }],
  ['WhatsApp does not know the message', { ...text, replyable: false }, open],
] as const)('no row when %s', async (_why, m, th) => {
  await chat(m, th);
  if (screen.queryByTestId(`bubble-${ID}`)) await hold();
  expect(screen.queryByTestId('reaction-bar')).toBeNull();
});
