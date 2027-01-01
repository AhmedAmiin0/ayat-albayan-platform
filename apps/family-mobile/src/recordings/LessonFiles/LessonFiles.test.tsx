import { fireEvent, screen, waitFor } from '@testing-library/react-native';
import { Linking } from 'react-native';
import { t } from '@ab/mobile-kit';
import { freshQueryClient, renderWithQuery } from '@ab/mobile-kit/testing';
import { LessonFiles } from '@/recordings/LessonFiles';
import { lessonPage } from '@/recordings/recordings.fixtures';
import { mockCall } from '@ab/testing/mock-call';

const mockApi = mockCall();
jest.mock('@ab/mobile-kit/lib/http/api', () => ({
  ...jest.requireActual('@ab/mobile-kit/lib/http/api'),
  call: (request: unknown) => mockApi.call(request),
}));

const F = t.lessonFiles;
const files = lessonPage().files;
const show = () =>
  renderWithQuery(<LessonFiles studentId="s1" reportId="r-L1" files={files} />, freshQueryClient());

beforeEach(() => {
  mockApi.reset('write');
  mockApi.onWrite(() => ({ url: 'https://files.example/x', expires_at: 'x' }));
  jest.spyOn(Linking, 'openURL').mockClear().mockResolvedValue(true);
});

test('the header counts the report PDF with the files; the PDF opens from a fresh link', async () => {
  await show();
  expect(screen.getByText(F.header.replace('{n}', '3'))).toBeTruthy();
  await fireEvent.press(screen.getByText(F.reportPdf));
  await waitFor(() => expect(Linking.openURL).toHaveBeenCalledWith('https://files.example/x'));
  expect(mockApi.writes()).toContainEqual({
    method: 'POST',
    path: '/portal/students/s1/reports/r-L1/url',
    body: undefined,
  });
});

test('a picture opens from its own link', async () => {
  await show();
  await fireEvent.press(screen.getByText('صفحة الواجب'));
  const link = '/portal/students/s1/lesson-files/f1/url';
  await waitFor(() =>
    expect(mockApi.writes()).toContainEqual({ method: 'POST', path: link, body: undefined }),
  );
});

test('a picture opens inside the app from its fresh link, not in another app', async () => {
  await show();
  await fireEvent.press(screen.getByText('صفحة الواجب'));
  expect(await screen.findByTestId('photo-viewer')).toBeTruthy();
  expect(screen.getByRole('image', { name: 'صفحة الواجب' }).props.source).toEqual({
    uri: 'https://files.example/x',
  });
  expect(Linking.openURL).not.toHaveBeenCalled();
});

test('a file that fails to open: the error line', async () => {
  mockApi.onWrite(() => Promise.reject(new Error('down')));
  await show();
  expect(screen.queryByText(F.fileFailed)).toBeNull();
  await fireEvent.press(screen.getByText('صفحة الواجب'));
  expect(await screen.findByText(F.fileFailed)).toBeTruthy();
});
