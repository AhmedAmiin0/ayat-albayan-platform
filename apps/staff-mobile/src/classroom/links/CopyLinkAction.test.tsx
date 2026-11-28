import { fireEvent, screen, waitFor } from '@testing-library/react-native';
import { Share } from 'react-native';
import { ApiError, t } from '@ab/mobile-kit';
import { renderWithQuery } from '@/test/query';
import { CopyLinkAction } from './CopyLinkAction';
import { mockCall } from '@ab/testing/mock-call';

const mockApi = mockCall();
jest.mock('@ab/mobile-kit/lib/http/api', () => ({
  ...jest.requireActual('@ab/mobile-kit/lib/http/api'),
  call: (request: unknown) => mockApi.call(request),
}));

let share: jest.SpyInstance;
beforeEach(() => {
  jest.clearAllMocks();
  share = jest.spyOn(Share, 'share').mockResolvedValue({ action: 'sharedAction' });
});
const press = () => fireEvent.press(screen.getByRole('button', { name: t.classroom.copyLink }));

test('a tap fetches a fresh URL (POST) and hands exactly it to the share sheet', async () => {
  mockApi.onWrite(() => ({ url: 'https://app/join/abc', expires_at: 'x' }));
  await renderWithQuery(<CopyLinkAction lessonId="l-1" />);
  await press();
  expect(await screen.findByText(t.classroom.linkWindow)).toBeTruthy();
  expect(mockApi.writes()).toContainEqual({
    method: 'POST',
    path: '/lessons/l-1/join-link/url',
    body: undefined,
  });
  expect(share).toHaveBeenCalledWith({ message: 'https://app/join/abc' });
  await press();
  expect(mockApi.writes()).toHaveLength(2);
});

test('an API refusal shows its message and opens no sheet', async () => {
  mockApi.onWrite(() => Promise.reject(new ApiError(403, null)));
  await renderWithQuery(<CopyLinkAction lessonId="l-1" />);
  await press();
  expect(await screen.findByText(t.mobileClassroom.linkForbidden)).toBeTruthy();
  expect(share).not.toHaveBeenCalled();
});

test('a share sheet that fails says so', async () => {
  mockApi.onWrite(() => ({ url: 'u', expires_at: 'x' }));
  share.mockRejectedValue(new Error('no sheet'));
  await renderWithQuery(<CopyLinkAction lessonId="l-1" />);
  await press();
  expect(await screen.findByText(t.mobileClassroom.linkShareFailed)).toBeTruthy();
});

test('a dismissed share sheet is not a success: no «link window» note', async () => {
  mockApi.onWrite(() => ({ url: 'u', expires_at: 'x' }));
  share.mockResolvedValue({ action: Share.dismissedAction });
  await renderWithQuery(<CopyLinkAction lessonId="l-1" />);
  await press();
  await waitFor(() => expect(share).toHaveBeenCalled());
  expect(screen.queryByText(t.classroom.linkWindow)).toBeNull();
  expect(screen.queryByText(t.mobileClassroom.linkShareFailed)).toBeNull();
});
