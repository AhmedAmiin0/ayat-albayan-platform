import { fireEvent, screen, waitFor } from '@testing-library/react-native';
import { Linking } from 'react-native';
import { t } from '../../../../../lib/i18n/i18n';
import { freshQueryClient, renderWithQuery } from '../../../../../testing/query';
import { ChannelMediaContext } from '../../../../media-port';
import { ChannelMediaSheet } from '../ChannelMediaSheet';
import { mediaRows } from '../channel-media-sheet.helpers';
import { mockCall } from '@ab/testing/mock-call';

const mockApi = mockCall();
jest.mock('../../../../../lib/http/api', () => ({
  ...jest.requireActual('../../../../../lib/http/api'),
  call: (request: unknown) => mockApi.call(request),
}));

const m = t.studentChannel.mediaTabs;
const AT = '2026-12-16T18:00:00.000Z';
const photo = {
  ...{ id: 'p1', source: 'message', tab: 'photos', title: 'صفحة.jpg', url: 'https://s/p1' },
  ...{ mime: 'image/jpeg', size_bytes: 9, duration_ms: null, created_at: AT, lesson_id: null },
};
const page = (groups: unknown[]) => ({ groups, next_before: null, server_now: AT });
const sheet = (audience: 'teacher' | 'portal') =>
  renderWithQuery(
    <ChannelMediaSheet open refs={{ audience, studentId: 's1' }} onClose={jest.fn()} />,
    freshQueryClient(),
  );

const openURL = jest.spyOn(Linking, 'openURL');
const inApp = (photosInApp: boolean) =>
  renderWithQuery(
    <ChannelMediaContext value={{ photosInApp }}>
      <ChannelMediaSheet open refs={{ audience: 'portal', studentId: 's1' }} onClose={jest.fn()} />
    </ChannelMediaContext>,
    freshQueryClient(),
  );

beforeEach(() => {
  mockApi.reset('read');
  openURL.mockReset().mockResolvedValue(true);
});

test('an app that shows photos itself opens a photo in the viewer, not in another app', async () => {
  mockApi.onRead(() => page([{ key: 'l:none', day: null, lesson: null, items: [photo] }]));
  await inApp(true);
  await fireEvent.press(await screen.findByRole('link', { name: 'صفحة.jpg' }));
  expect(screen.getByTestId('photo-viewer')).toBeOnTheScreen();
  expect(openURL).not.toHaveBeenCalled();
  await fireEvent(screen.getByTestId('photo-viewer'), 'requestClose');
  expect(screen.queryByTestId('photo-viewer')).toBeNull();
});

test('any other app still opens a photo in the phone’s own app', async () => {
  mockApi.onRead(() => page([{ key: 'l:none', day: null, lesson: null, items: [photo] }]));
  await inApp(false);
  await fireEvent.press(await screen.findByRole('link', { name: 'صفحة.jpg' }));
  expect(openURL).toHaveBeenCalledWith('https://s/p1');
  expect(screen.queryByTestId('photo-viewer')).toBeNull();
});

test('the teacher reads photos by lesson: the group heading, then the photo', async () => {
  mockApi.onRead(() => page([{ key: 'l:none', day: null, lesson: null, items: [photo] }]));
  await sheet('teacher');
  expect(await screen.findByRole('header', { name: m.noLesson })).toBeOnTheScreen();
  expect(screen.getByRole('link', { name: 'صفحة.jpg' })).toBeOnTheScreen();
  expect(mockApi.reads()[0]?.path).toMatch(
    /^\/teachers\/me\/channels\/s1\/media\?tab=photos&group=by_lesson/,
  );
});

test('the family switches tab and grouping; an empty tab says so', async () => {
  mockApi.onRead(() => page([]));
  await sheet('portal');
  await fireEvent.press(await screen.findByText(m.tabs.voices));
  await fireEvent.press(screen.getByText(m.groupings.by_date));
  expect(await screen.findByText(m.empty.voices)).toBeOnTheScreen();
  await waitFor(() =>
    expect(mockApi.reads().at(-1)?.path).toMatch(/channel\/media\?tab=voices&group=by_date/),
  );
});

test('the flat list: each group heading, then its items', () => {
  const words = { lessonOf: 'حلقة {date}', noLesson: 'خارج' };
  const ctx = { tz: 'UTC', locale: 'ar' as const, cycle: '12' as const, words };
  const groups = [
    {
      key: 'l:none',
      day: null,
      lesson: null,
      items: [{ ...photo, source: 'message' as const, tab: 'photos' as const }],
    },
  ];
  expect(mediaRows(groups, ctx).map((r) => [r.kind, r.key])).toEqual([
    ['head', 'h:l:none'],
    ['item', 'i:p1'],
  ]);
});
