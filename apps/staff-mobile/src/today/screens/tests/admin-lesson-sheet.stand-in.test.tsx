import { mockCall } from '@ab/testing/mock-call';
import { fireEvent, screen, waitFor } from '@testing-library/react-native';
import { useState } from 'react';
import { Note, pathKey, t } from '@ab/mobile-kit';
import { candidate, FIRST, firstLesson, SARA } from '@/teaching/stand-in/testing/leave.fixture';
import { createTestQueryClient, renderWithQuery, seedPublicConfig } from '@/test/query';
import { AdminLessonSheet, useLessonAction } from '@/today';

const mockApi = mockCall();
jest.mock('@ab/mobile-kit/lib/http/api', () => ({
  ...jest.requireActual('@ab/mobile-kit/lib/http/api'),
  call: (request: unknown) => mockApi.call(request),
}));

const S = t.hr.standIn;
const row = firstLesson().build();
const regular_teacher = { id: SARA, display_name_ar: 'سارة حسن', tz: 'Asia/Riyadh' };
const HELD = { ...row.lesson, regular_teacher };
const press = (name: string | RegExp) => fireEvent.press(screen.getByRole('button', { name }));

/** A screen as Today or the card of a student: the sheet, and the line under it. */
function Host() {
  const [open, setOpen] = useState(true);
  const action = useLessonAction();
  return (
    <>
      {action.notice ? <Note>{action.notice}</Note> : null}
      <AdminLessonSheet
        lesson={open ? HELD : null}
        onClose={() => setOpen(false)}
        action={action}
      />
    </>
  );
}

beforeEach(async () => {
  mockApi.reset();
  jest.useFakeTimers({ advanceTimers: true, now: new Date('2027-01-10T09:00:00Z') });
  mockApi.onRead(({ path }) =>
    path.endsWith('/stand-ins')
      ? {
          server_now: HELD.starts_at,
          students: row.students,
          teacher_has_login: true,
          items: [candidate()],
        }
      : new Promise(() => undefined),
  );
  mockApi.answer('POST', `/lessons/${FIRST}/reschedule`, { ...HELD, id: SARA });
  const client = createTestQueryClient();
  seedPublicConfig(client, { hr_leave_lessons_enabled: true });
  client.setQueryData(pathKey('/auth/me'), { role: 'admin', permissions: ['lessons.write'] });
  await renderWithQuery(<Host />, client);
});
afterEach(() => jest.useRealTimers());

test('the sheet of a lesson a stand-in holds says instead of whom, with the way to change it', () => {
  expect(screen.getByText(S.insteadOf.replace('{name}', 'سارة حسن'))).toBeTruthy();
  expect(screen.getByRole('button', { name: S.change.action })).toBeTruthy();
});

test('once changed the sheet closes, for its lesson is another one now, and says it was saved', async () => {
  await press(S.change.action);
  await fireEvent.press(await screen.findByRole('radio', { name: /هدى سمير/ }));
  await press(S.change.save);
  await waitFor(() => expect(screen.queryByText(t.lessons.details)).toBeNull());
  expect(screen.getByText(`${S.change.done} ${S.toldChanged}`)).toBeTruthy();
});
