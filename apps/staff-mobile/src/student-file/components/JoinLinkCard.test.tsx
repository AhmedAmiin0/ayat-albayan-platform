import { fireEvent, screen, waitFor } from '@testing-library/react-native';
import { Share } from 'react-native';
import { renderWithQuery } from '@/test/query';
import { t } from '@ab/mobile-kit';
import { JoinLinkCard } from './JoinLinkCard';
import { mockCall } from '@ab/testing/mock-call';

const J = t.mobileStudentFile.joinLink;
const STUDENT = '00000000-0000-4000-8000-0000000000b1';
const mockApi = mockCall();
jest.mock('@ab/mobile-kit/lib/http/api', () => ({
  ...jest.requireActual('@ab/mobile-kit/lib/http/api'),
  call: (request: unknown) => mockApi.call(request),
}));

let share: jest.SpyInstance;
beforeEach(() => {
  mockApi.reset('write');
  share = jest.spyOn(Share, 'share').mockResolvedValue({ action: Share.sharedAction });
});
afterEach(() => share.mockRestore());

test('asks before rotating, POSTs join-link, then shares the link with the student name', async () => {
  mockApi.onWrite(() => ({ url: 'https://app.test/s/abc' }));
  await renderWithQuery(<JoinLinkCard studentId={STUDENT} studentName="هدى" />);
  await fireEvent.press(screen.getByText(J.create));
  expect(mockApi.writes()).toHaveLength(0);
  expect(screen.getByText(J.confirm)).toBeTruthy();
  await fireEvent.press(screen.getByText(J.confirmAction));
  await waitFor(() =>
    expect(mockApi.writes()).toContainEqual({
      method: 'POST',
      path: `/students/${STUDENT}/join-link`,
      body: undefined,
    }),
  );
  await waitFor(() =>
    expect(share).toHaveBeenCalledWith({
      message: J.share.replace('{name}', 'هدى').replace('{url}', 'https://app.test/s/abc'),
    }),
  );
});

test('a failed request says so and shares nothing', async () => {
  mockApi.onWrite(() => Promise.reject(new Error('x')));
  await renderWithQuery(<JoinLinkCard studentId={STUDENT} studentName="هدى" />);
  await fireEvent.press(screen.getByText(J.create));
  await fireEvent.press(screen.getByText(J.confirmAction));
  expect(await screen.findByText(J.error)).toBeTruthy();
  expect(share).not.toHaveBeenCalled();
});

test('cancel closes the question without a request', async () => {
  await renderWithQuery(<JoinLinkCard studentId={STUDENT} studentName="هدى" />);
  await fireEvent.press(screen.getByText(J.create));
  await fireEvent.press(screen.getByText(t.common.cancel));
  expect(screen.getByText(J.create)).toBeTruthy();
  expect(mockApi.writes()).toHaveLength(0);
});

test('a dismissed or failed share keeps the new link on screen to copy or share again', async () => {
  mockApi.onWrite(() => ({ url: 'https://app.test/s/abc' }));
  share.mockRejectedValueOnce(new Error('no share'));
  await renderWithQuery(<JoinLinkCard studentId={STUDENT} studentName="هدى" />);
  await fireEvent.press(screen.getByText(J.create));
  await fireEvent.press(screen.getByText(J.confirmAction));
  expect(await screen.findByText(J.shareFailed)).toBeTruthy();
  expect(screen.queryByText(J.error)).toBeNull();
  expect(screen.getByText('https://app.test/s/abc')).toBeTruthy();
  await fireEvent.press(screen.getByText(J.shareAgain));
  await waitFor(() => expect(share).toHaveBeenCalledTimes(2));
  await waitFor(() => expect(screen.queryByText(J.shareFailed)).toBeNull());
  expect(mockApi.writes()).toHaveLength(1);
});
