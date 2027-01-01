import { fireEvent, screen } from '@testing-library/react-native';
import { Linking } from 'react-native';
import { t } from '@ab/mobile-kit';
import { freshQueryClient, renderWithQuery } from '@ab/mobile-kit/testing';
import { LessonResources } from './LessonResources';
import { mockCall } from '@ab/testing/mock-call';

const mockApi = mockCall({ strict: true });
jest.mock('@ab/mobile-kit/lib/http/api', () => ({
  ...jest.requireActual('@ab/mobile-kit/lib/http/api'),
  call: (request: unknown) => mockApi.call(request),
}));

const STUDENT = '11111111-1111-4111-8111-111111111111';
const LESSON = '22222222-2222-4222-8222-222222222222';
const PATH = `/portal/students/${STUDENT}/lessons/${LESSON}/resources`;
const S = t.portal.lessonScreen;
const item = (over: object) => ({
  id: '33333333-3333-4333-8333-333333333333',
  lesson_id: LESSON,
  kind: 'file',
  title: 'سورة الملك.pdf',
  url: 'https://files.example.com/signed/1',
  mime: 'application/pdf',
  size_bytes: 1200,
  duration_ms: null,
  created_at: '2026-12-16T10:00:00.000Z',
  ...over,
});

const show = (items: object[]) => {
  mockApi.answer('GET', PATH, { items });
  return renderWithQuery(
    <LessonResources studentId={STUDENT} lessonId={LESSON} />,
    freshQueryClient(),
  );
};

const openURL = jest.spyOn(Linking, 'openURL');

beforeEach(() => {
  mockApi.reset();
  openURL.mockReset();
  openURL.mockResolvedValue(true);
});

test('nothing attached yet: the section and its quiet line', async () => {
  await show([]);
  expect(await screen.findByText(S.resourcesEmpty)).toBeTruthy();
  expect(screen.getByRole('header', { name: S.resources })).toBeTruthy();
  expect(mockApi.reads()).toContainEqual({ method: 'GET', path: PATH });
});

test('a file, a link and a voice note open in the phone’s own app for them', async () => {
  await show([
    item({}),
    item({
      id: '44444444-4444-4444-8444-444444444444',
      kind: 'voice',
      title: 'تسميع',
      url: 'https://files.example.com/v',
    }),
  ]);
  expect(await screen.findByText(S.resourceKinds.file)).toBeTruthy();
  expect(screen.getByText(S.resourceKinds.voice)).toBeTruthy();
  await fireEvent.press(screen.getByText('تسميع'));
  expect(openURL).toHaveBeenCalledWith('https://files.example.com/v');
});

test('a file without a signed link says why and opens nothing', async () => {
  await show([item({ url: null })]);
  await fireEvent.press(await screen.findByText(S.resourceMissing));
  expect(openURL).not.toHaveBeenCalled();
});

test('a failed read offers the retry', async () => {
  mockApi.onRead(() => Promise.reject(new Error('down')));
  await renderWithQuery(
    <LessonResources studentId={STUDENT} lessonId={LESSON} />,
    freshQueryClient(),
  );
  expect(await screen.findByRole('button', { name: t.mobile.retry })).toBeTruthy();
});

test('a picture opens inside the app, never in another app', async () => {
  await show([item({ title: 'لوح الحلقة', mime: 'image/jpeg' })]);
  await fireEvent.press(await screen.findByText('لوح الحلقة'));
  expect(screen.getByTestId('photo-viewer')).toBeTruthy();
  expect(screen.getByRole('image', { name: 'لوح الحلقة' }).props.source).toEqual({
    uri: 'https://files.example.com/signed/1',
  });
  expect(openURL).not.toHaveBeenCalled();
  await fireEvent.press(screen.getByRole('button', { name: t.common.close }));
  expect(screen.queryByTestId('photo-viewer')).toBeNull();
});

test('a PDF still opens in the phone’s own app', async () => {
  await show([item({})]);
  await fireEvent.press(await screen.findByText('سورة الملك.pdf'));
  expect(openURL).toHaveBeenCalledWith('https://files.example.com/signed/1');
  expect(screen.queryByTestId('photo-viewer')).toBeNull();
});
