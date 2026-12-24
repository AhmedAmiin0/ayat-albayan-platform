import { fireEvent, screen } from '@testing-library/react-native';
import type { LessonView } from '@ab/schedule';
import { t } from '@ab/mobile-kit';
import { noConfirmQueryClient, renderWithQuery } from '@/test/query';
import { OVERVIEW } from '@/calendar/overview/overview-fixtures';
import { LessonRowActions } from '@/calendar/agenda/LessonRowActions/LessonRowActions';
import { mockCall } from '@ab/testing/mock-call';

const mockApi = mockCall();
mockApi.onRead(() => new Promise(() => undefined));
jest.mock('@ab/mobile-kit/lib/http/api', () => ({
  ...jest.requireActual('@ab/mobile-kit/lib/http/api'),
  call: (request: unknown) => mockApi.call(request),
}));

const base = OVERVIEW.lessons.find((l) => l.id === 'l-pending');
const REFUSED = 'refused';
const actionWith = (busyId: string | null, error: string | null) => ({
  busyId,
  errorFor: () => error,
  confirm: jest.fn(),
  cancel: jest.fn(),
  correct: jest.fn(),
});
const ui = (lesson: LessonView, action: ReturnType<typeof actionWith>) => (
  <LessonRowActions lesson={lesson} action={action as never} onReschedule={jest.fn()} />
);

async function typedCancel() {
  if (!base) throw new Error('fixture');
  const lesson = { ...base, status: 'scheduled' as const };
  const view = await renderWithQuery(ui(lesson, actionWith(null, null)), noConfirmQueryClient());
  await fireEvent.press(screen.getByRole('button', { name: new RegExp(t.today.cancel) }));
  await fireEvent.press(screen.getByRole('radio', { name: t.lessons.by.student }));
  await fireEvent.changeText(screen.getByLabelText(t.lessons.reason), 'سفر');
  return { lesson, view };
}

test('while the cancel is sent (shown cancelled at once), the form and its reason stay', async () => {
  const { lesson, view } = await typedCancel();
  await view.rerender(ui({ ...lesson, status: 'excused' }, actionWith(lesson.id, null)));
  expect(screen.getByDisplayValue('سفر')).toBeTruthy();
});

test('a refused cancel keeps what was typed and says why under the form', async () => {
  const { lesson, view } = await typedCancel();
  await view.rerender(ui({ ...lesson, status: 'excused' }, actionWith(lesson.id, null)));
  await view.rerender(ui(lesson, actionWith(null, REFUSED)));
  expect(screen.getByDisplayValue('سفر')).toBeTruthy();
  expect(screen.getByRole('radio', { name: t.lessons.by.student, checked: true })).toBeTruthy();
  expect(screen.getByText(REFUSED)).toBeTruthy();
});
