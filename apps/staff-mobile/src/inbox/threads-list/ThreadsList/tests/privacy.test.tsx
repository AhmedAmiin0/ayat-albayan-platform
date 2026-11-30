import type { ThreadView } from '@ab/shared';
import { screen } from '@testing-library/react-native';
import { t } from '@ab/mobile-kit';
import { renderWithQuery } from '@/test/query';
import { readable, SHOWN } from '@/inbox/screens/privacy.helpers';
import { thread, uid } from '@/inbox/shared/thread-fixtures';
import { ThreadModeProvider } from '@/inbox/thread/hooks/thread-mode';
import { ThreadsList } from '@/inbox/threads-list/ThreadsList/ThreadsList';
import { mockCall } from '@ab/testing/mock-call';

const mockApi = mockCall();
mockApi.answer('GET', '/chat-lists', []);
jest.mock('@ab/mobile-kit/lib/http/api', () => ({
  ...jest.requireActual('@ab/mobile-kit/lib/http/api'),
  call: (request: unknown) => mockApi.call(request),
}));
jest.mock('expo-router', () => ({ router: { push: jest.fn() } }));

const base: ThreadView = {
  ...thread,
  guardian_id: uid('g1'),
  lead_id: null,
  lead_status: null,
  lead_source: null,
};
const named: ThreadView = { ...base, display_name: 'أم يوسف' };
const unnamed: ThreadView = { ...base, phone_e164: '+966552147731', display_name: null };

function renderAs(teacher: boolean, items: ThreadView[]) {
  mockApi.onRead(() => ({ items, total: items.length, page: 1, pageSize: 25 }));
  const mode = teacher
    ? ({ kind: 'teacher', teacherId: 't-abrar' } as const)
    : ({ kind: 'admin' } as const);
  return renderWithQuery(
    <ThreadModeProvider value={mode}>
      <ThreadsList />
    </ThreadModeProvider>,
  );
}

test('teacher: a named thread shows the name, never the number', async () => {
  await renderAs(true, [named]);
  await screen.findByText('أم يوسف');
  for (const s of SHOWN) expect(readable()).not.toContain(s);
});

test('teacher: an unnamed thread says who it is, never the number', async () => {
  await renderAs(true, [unnamed]);
  await screen.findAllByText(t.inbox.kind.guardian);
  for (const s of [...SHOWN, '7731']) expect(readable()).not.toContain(s);
});

test('admin: a named row shows only the name (no tags), the number stands in for a missing one', async () => {
  await renderAs(false, [named, unnamed]);
  await screen.findByText('أم يوسف');
  expect(readable()).not.toContain('+966 55 214 7730');
  expect(readable()).toContain('+966 55 214 7731');
});
