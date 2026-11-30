import type { LessonView } from '@ab/schedule';
import type { TemplateView } from '@ab/shared';
import { fireEvent, screen, waitFor } from '@testing-library/react-native';
import { ApiError, t } from '@ab/mobile-kit';
import { renderWithQuery } from '@/test/query';
import { meetReminder } from '@/inbox/shared/thread-fixtures';
import { FeedbackRequestButton } from './FeedbackRequestButton';
import { mockCall } from '@ab/testing/mock-call';

const mockApi = mockCall();
jest.mock('@ab/mobile-kit/lib/http/api', () => ({
  ...jest.requireActual('@ab/mobile-kit/lib/http/api'),
  call: (request: unknown) => mockApi.call(request),
}));
const template = (status: TemplateView['status']): TemplateView[] => [
  { ...meetReminder, key: 'lesson_feedback_request', status },
];

const text = t.mobile.feedback;
const lesson = (status: string, names = ['يوسف أحمد']) =>
  ({
    id: 'l-1',
    status,
    students: names.map((name, i) => ({ id: `s-${i + 1}`, name })),
  }) as unknown as LessonView;
const named = (name: string) => ({ name: text.sendFor.replace('{name}', name) });

beforeEach(() => {
  jest.clearAllMocks();
  mockApi.onRead(() => template('approved'));
});

const queued = {
  requested_at: '2026-10-03T09:00:00+00:00',
  expires_at: '2026-10-10T09:00:00+00:00',
  replayed: false,
  message_status: 'queued',
};

test('a completed lesson: «أرسل طلب الرأي» posts the student, then says «اتبعت» and stays off', async () => {
  mockApi.onWrite(() => queued);
  await renderWithQuery(<FeedbackRequestButton lesson={lesson('completed')} />);
  await waitFor(() =>
    expect(screen.getByRole('button', named('يوسف أحمد')).props.accessibilityState.disabled).toBe(
      false,
    ),
  );
  await fireEvent.press(screen.getByRole('button', named('يوسف أحمد')));
  expect(mockApi.writes()).toContainEqual({
    method: 'POST',
    path: '/lessons/l-1/feedback-request',
    body: {
      studentId: 's-1',
    },
  });
  const sent = await screen.findByText(text.sent);
  expect(sent).toBeTruthy();
  expect(screen.getByRole('button', named('يوسف أحمد')).props.accessibilityState.disabled).toBe(
    true,
  );
});

test.each([
  ['completed', 1],
  ['late', 1],
  ['scheduled', 0],
  ['confirmed', 0],
  ['cancelled_by_admin', 0],
  ['no_show', 0],
])('a %s lesson offers %i «أرسل طلب الرأي» button(s)', async (status, count) => {
  await renderWithQuery(<FeedbackRequestButton lesson={lesson(status)} />);
  expect(screen.queryAllByText(text.send)).toHaveLength(count);
});

test('the template not approved yet: the refusal is said in words, and the button stays usable', async () => {
  mockApi.onWrite(() => Promise.reject(new ApiError(409, { code: 'template_not_approved' })));
  await renderWithQuery(<FeedbackRequestButton lesson={lesson('completed')} />);
  await waitFor(() =>
    expect(screen.getByRole('button', named('يوسف أحمد')).props.accessibilityState.disabled).toBe(
      false,
    ),
  );
  await fireEvent.press(screen.getByRole('button', named('يوسف أحمد')));
  expect(await screen.findByText(text.error.template_not_approved)).toBeTruthy();
  expect(screen.getByRole('button', named('يوسف أحمد')).props.accessibilityState.disabled).toBe(
    false,
  );
});

test('a group lesson: one button per student, each with its own state', async () => {
  mockApi.onWrite(() => queued);
  await renderWithQuery(
    <FeedbackRequestButton lesson={lesson('completed', ['يوسف أحمد', 'مريم علي'])} />,
  );
  await waitFor(() =>
    expect(screen.getByRole('button', named('مريم علي')).props.accessibilityState.disabled).toBe(
      false,
    ),
  );
  await fireEvent.press(screen.getByRole('button', named('مريم علي')));
  expect(mockApi.writes()).toContainEqual({
    method: 'POST',
    path: '/lessons/l-1/feedback-request',
    body: {
      studentId: 's-2',
    },
  });
  expect(await screen.findAllByText(text.sent)).toHaveLength(1);
  expect(screen.getByRole('button', named('يوسف أحمد')).props.accessibilityState.disabled).toBe(
    false,
  );
});

test('the template not approved on WhatsApp yet: the button is off and the note says why', async () => {
  mockApi.onRead(() => template('pending'));
  await renderWithQuery(<FeedbackRequestButton lesson={lesson('completed')} />);
  expect(await screen.findByText(t.feedback.templateNotApproved)).toBeTruthy();
  expect(screen.getByRole('button', named('يوسف أحمد')).props.accessibilityState.disabled).toBe(
    true,
  );
});

test('a student who was absent or excused gets no button, a sibling who came does', async () => {
  const students = [
    { id: 's-1', name: 'يوسف أحمد', attendance: 'absent' },
    { id: 's-2', name: 'مريم علي', attendance: 'on_time' },
  ];
  await renderWithQuery(
    <FeedbackRequestButton
      lesson={{ ...lesson('completed'), students } as unknown as LessonView}
    />,
  );
  expect(screen.queryByRole('button', named('يوسف أحمد'))).toBeNull();
  expect(screen.getByRole('button', named('مريم علي'))).toBeTruthy();
});
