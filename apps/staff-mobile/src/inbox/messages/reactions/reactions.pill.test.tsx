import { fireEvent, screen, within } from '@testing-library/react-native';
import { t } from '@ab/mobile-kit';
import { thread } from '@/inbox/shared/thread-fixtures';
import { emojiLabel } from './ReactionBar';
import { mockCall } from '@ab/testing/mock-call';
import { bar, chat, emojiOf, hold } from './reactions.testing';
import { ID, PATH, text } from './reactions.data';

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

test('a refused reaction puts the bubble back and says why', async () => {
  mockApi.onWrite(() => Promise.reject(new Error('offline')));
  await chat(text);
  await hold();
  await fireEvent.press(bar().getByRole('button', { name: emojiLabel('❤️') }));
  expect(await screen.findByText(t.inbox.reactions.failed)).toBeTruthy();
  expect(screen.queryByTestId(`reaction-pill-${ID}`)).toBeNull();
});

test('the pill: who reacted, «إزالة» on ours', async () => {
  await chat({ ...text, reactions: { theirs: '❤️', ours: '👍', ours_by: 'هبة' } });
  const pill = screen.getByTestId(`reaction-pill-${ID}`);
  expect(pill.props.accessibilityLabel).toBe(t.inbox.reactions.pill.replace('{list}', '❤️ 👍'));
  await fireEvent.press(pill);
  const sheet = within(screen.getByTestId('reactors-sheet'));
  expect(sheet.getByText(thread.display_name ?? '')).toBeTruthy();
  expect(sheet.getByText('هبة')).toBeTruthy();
  await fireEvent.press(
    sheet.getByRole('button', { name: t.inbox.reactions.removeLabel.replace('{emoji}', '👍') }),
  );
  expect(mockApi.writes()).toContainEqual({
    method: 'PUT',
    path: PATH,
    body: { emoji: null, clientRequestId: expect.any(String) },
  });
});
