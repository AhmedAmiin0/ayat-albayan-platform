import { fireEvent, screen, waitFor } from '@testing-library/react-native';
import type { ThreadLesson } from '@ab/shared';
import { selfPermissionsOf, type Permission } from '@ab/catalog';
import { Pressable, Text } from 'react-native';
import { t, pathKey } from '@ab/mobile-kit';
import { createTestQueryClient, renderWithQuery, seedPublicConfig } from '@/test/query';
import { message, PHONE } from '@/inbox/shared/thread-fixtures';
import { scheduleLesson } from '@/sales/sales/testing/fixtures';
import { lesson as lessonRow } from '@/today/testing/fixtures';
import { answered } from '@/today/testing/answered';
import { ReplyActionsProvider, ReplyNoteLine } from './index';
import { mockCall } from '@ab/testing/mock-call';

const mockApi = mockCall({ strict: true });
jest.mock('@ab/mobile-kit/lib/http/api', () => ({
  ...jest.requireActual('@ab/mobile-kit/lib/http/api'),
  call: (request: unknown) => mockApi.call(request),
}));
// The sheets are their own features' (Reschedule / SalesReschedule tests): here, which one opens on
// which lesson.
function mockSheet(who: string) {
  return function Sheet(p: { lesson: { id: string } | null; onDone: () => void }) {
    return (
      <Pressable accessibilityRole="button" onPress={p.onDone}>
        <Text>{`${who} ${p.lesson?.id ?? ''}`}</Text>
      </Pressable>
    );
  };
}
jest.mock('@/teaching', () => ({
  ...jest.requireActual('@/teaching'),
  RescheduleSheet: mockSheet('admin'),
}));
jest.mock('@/sales/sales', () => ({
  ...jest.requireActual('@/sales/sales'),
  SalesRescheduleSheet: mockSheet('sales'),
}));

const MOVED_ID = 'a1000000-0000-4000-8000-000000000001';
const ROW = answered(lessonRow({ id: 'l-1', starts_at: '2099-10-04T14:00:00.000Z' }));
const LESSON: ThreadLesson = {
  id: ROW.id,
  starts_at: '2099-10-04T14:00:00Z',
  ends_at: '2099-10-04T15:00:00Z',
  status: 'scheduled',
  meeting_link: null,
  student_names: ['ياسين'],
  tz: 'Asia/Riyadh',
};
const ASK = message({
  id: 'm-r',
  direction: 'inbound',
  body: 'تأجيل الحلقة إلى غدا',
  guardian_id: 'g-1',
});
const YES = message({ id: 'm-y', direction: 'inbound', body: 'ايوة', guardian_id: 'g-1' });
const NO = 'لم تتأكد أي حلقة بهذا الرد';
const SALES: Permission[] = [
  ...selfPermissionsOf('sales'),
  'lessons.reschedule',
  'lessons.confirm',
];

/** `required`: settings.lesson_confirmation_required (default OFF). */
async function renderNote(m: typeof ASK, permissions?: Permission[], required = true) {
  const client = createTestQueryClient();
  seedPublicConfig(client, { lesson_confirmation_required: required });
  if (permissions) client.setQueryData(pathKey('/auth/me'), { role: 'sales', permissions });
  await renderWithQuery(
    <ReplyActionsProvider phone={PHONE} lessons={[LESSON]}>
      <ReplyNoteLine message={m} />
    </ReplyActionsProvider>,
    client,
  );
}

beforeEach(() => {
  mockApi.reset('read');
  mockApi.reset('write');
});

test('«تأجيل الحلقة», admin: «تغيير الموعد» opens the admin sheet on the family’s next lesson; then the note says it moved', async () => {
  mockApi.onRead(() => [ROW]);
  await renderNote(ASK);
  expect(screen.getByText(t.inbox.quickReply.reschedule)).toBeTruthy();
  await fireEvent.press(screen.getByRole('button', { name: /^تغيير موعد حلقة/ }));
  await fireEvent.press(await screen.findByText(`admin ${ROW.id}`));
  expect(mockApi.reads()).toContainEqual(
    expect.objectContaining({
      method: 'GET',
      path: '/lessons?from=2099-10-04T14%3A00%3A00.000Z&to=2099-10-04T14%3A01%3A00.000Z',
    }),
  );
  expect(await screen.findByText(t.inbox.quickReply.rescheduled)).toBeTruthy();
  expect(screen.queryByRole('button', { name: /^تغيير موعد حلقة/ })).toBeNull();
});

test('«تأجيل الحلقة», sales: her one-lesson sheet, the lesson read from that Riyadh day', async () => {
  mockApi.onRead(() => ({ date: '2099-10-04', lessons: [scheduleLesson({ id: ROW.id })] }));
  await renderNote(ASK, SALES);
  await fireEvent.press(screen.getByRole('button', { name: /^تغيير موعد حلقة/ }));
  expect(await screen.findByText(`sales ${ROW.id}`)).toBeTruthy();
  expect(mockApi.reads()).toContainEqual(
    expect.objectContaining({
      method: 'GET',
      path: '/sales/schedule?date=2099-10-04',
    }),
  );
});

test('«تأجيل الحلقة», sales: a day answer outside its schema opens no sheet', async () => {
  const lesson = { ...scheduleLesson({ id: ROW.id }), status: 'gone' };
  mockApi.onRead(() => ({ date: '2099-10-04', lessons: [lesson] }));
  await renderNote(ASK, SALES);
  await fireEvent.press(screen.getByRole('button', { name: /^تغيير موعد حلقة/ }));
  expect(await screen.findByText(t.inbox.replyAction.notFound)).toBeTruthy();
  expect(screen.queryByText(`sales ${ROW.id}`)).toBeNull();
});

test('no right to move: «طلب تغيير الموعد» and no button', async () => {
  await renderNote(ASK, ['lessons.confirm']);
  expect(screen.getByText(t.inbox.quickReply.rescheduleNoLesson)).toBeTruthy();
  expect(screen.queryByRole('button')).toBeNull();
});

test('«ايوة»: «تأكيد الحلقة» on its scheduled lesson, never «no lesson was confirmed»', async () => {
  mockApi.onWrite(() => ({ id: MOVED_ID, starts_at: ROW.starts_at, status: 'confirmed' }));
  await renderNote(YES, SALES);
  expect(screen.queryByText(NO)).toBeNull();
  await fireEvent.press(screen.getByRole('button', { name: /^تأكيد حلقة/ }));
  const path = `/sales/lessons/${ROW.id}/confirm`;
  await waitFor(() =>
    expect(mockApi.writes()).toContainEqual({ method: 'POST', path: path, body: undefined }),
  );
});

test('«ايوة» without the right to confirm: nothing at all', async () => {
  await renderNote(YES, ['lessons.reschedule']);
  expect(screen.queryByRole('button')).toBeNull();
  expect(screen.queryByText(NO)).toBeNull();
  expect(screen.queryByText(t.inbox.replyAction.confirm)).toBeNull();
});

test('«ايوة» while no confirmation is required (the default): no «تأكيد الحلقة»', async () => {
  await renderNote(YES, SALES, false);
  expect(screen.queryByRole('button', { name: /^تأكيد حلقة/ })).toBeNull();
  expect(screen.queryByText(t.inbox.replyAction.confirm)).toBeNull();
});
