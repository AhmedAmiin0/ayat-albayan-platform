import { fireEvent, screen, waitFor } from '@testing-library/react-native';
import { ApiError, t } from '@ab/mobile-kit';
import { mockCall } from '@ab/testing/mock-call';
import { renderWithQuery } from '@/test/query';
import { jana, lesson, yusuf } from '@/today/testing/fixtures';
import { StudentPlaceActions } from '@/teaching/places/StudentPlaceActions';

const mockApi = mockCall();
jest.mock('@ab/mobile-kit/lib/http/api', () => ({
  ...jest.requireActual('@ab/mobile-kit/lib/http/api'),
  call: (request: unknown) => mockApi.call(request),
}));
jest.mock('@ab/mobile-kit/auth/use-permissions', () => ({ usePermissions: () => () => true }));

const words = t.lessons.place;
const PREVIEW = {
  ...{ remaining: null, owner: false, family_told: true, package: null },
  has_files: { one: false, remaining: false },
};
const press = (name: string) => fireEvent.press(screen.getByRole('button', { name }));

/** The sheet with a removal on its way; `answer` lets the api speak. */
async function saving() {
  const answer = {
    done: (_: object): void => undefined,
    refused: (_: Error): void => undefined,
  };
  mockApi.onRead(async ({ path }) =>
    path.endsWith('/students')
      ? { students: [yusuf, jana].map((s) => ({ ...s, counted: true, on_lesson: true })) }
      : PREVIEW,
  );
  mockApi.onWrite(
    () =>
      new Promise((resolve, reject) => {
        answer.done = resolve;
        answer.refused = reject;
      }),
  );
  const two = lesson({ id: 'l1', students: [yusuf, jana] });
  await renderWithQuery(<StudentPlaceActions lesson={two} />);
  await press(words.remove);
  await fireEvent.press(await screen.findByRole('radio', { name: jana.name }));
  await screen.findByText(words.removeNotTold);
  await press(words.removeSubmit);
  await screen.findByRole('button', { name: t.common.saving });
  return answer;
}

beforeEach(() => {
  mockApi.reset();
  jest.useFakeTimers({ now: new Date('2026-10-01T10:00:00Z'), advanceTimers: true });
});
afterEach(() => jest.useRealTimers());

test('Close waits for the answer: the sheet goes with what was done', async () => {
  const answer = await saving();
  await press(t.common.close);
  expect(screen.getByRole('button', { name: t.common.saving })).toBeTruthy();
  answer.done({ lessons: 1, family_told: false });
  expect(await screen.findByText(words.removed)).toBeTruthy();
  expect(screen.queryByText(words.whoLeaves)).toBeNull();
});

test('a refusal is said in the sheet that is still open, and Close works again', async () => {
  const answer = await saving();
  await press(t.common.close);
  answer.refused(new ApiError(409, { code: 'lesson_changed' }));
  expect(await screen.findByText(words.error.lesson_changed)).toBeTruthy();
  await screen.findByRole('button', { name: words.removeSubmit });
  await press(t.common.close);
  await waitFor(() => expect(screen.queryByText(words.whoLeaves)).toBeNull());
});
