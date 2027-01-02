import { fireEvent, screen } from 'expo-router/testing-library';
import { t } from '@ab/mobile-kit';
import { SENT_REPORT as SENT, withSibling } from '@ab/shared/testing';
import { mockCall } from '@ab/testing/mock-call';
import { formResponse } from '@/teacher/report/testing/fixtures';
import { go, openForm, serveForm, shown, student } from './group-app.testing';

const mockApi = mockCall();
jest.mock('@ab/mobile-kit/lib/http/api', () => ({
  ...jest.requireActual('@ab/mobile-kit/lib/http/api'),
  call: (request: unknown) => mockApi.call(request),
}));

const g = t.reports.group;
const late = () => screen.getByRole('radio', { name: t.enums.attendance.late });

beforeEach(() => mockApi.reset());

test('a row names every student, says sent or missing in words, and counts them', async () => {
  serveForm(mockApi, withSibling(formResponse(SENT)));
  await openForm();
  expect(student(`يوسف أحمد · ${g.sent}`)).toBeTruthy();
  expect(student(`آية · ${g.missing}`)).toBeTruthy();
  expect(screen.getByText('أُرسل 1 من 2')).toBeTruthy();
});

test('opens on the first student without a sent report, one form at a time', async () => {
  serveForm(mockApi, withSibling(formResponse(SENT)));
  await openForm();
  expect(shown('آية')).toBeTruthy();
  expect(shown('يوسف أحمد')).toBeNull();
  await go('يوسف أحمد');
  expect(shown('يوسف أحمد')).toBeTruthy();
  expect(shown('آية')).toBeNull();
});

test('opens on the student whose row was pressed', async () => {
  serveForm(mockApi, withSibling(formResponse()));
  await openForm('s-2');
  expect(shown('آية')).toBeTruthy();
});

test('each student keeps an own attendance', async () => {
  serveForm(mockApi, withSibling(formResponse()));
  await openForm();
  await fireEvent.press(late());
  expect(late().props.accessibilityState).toMatchObject({ checked: true });
  await go('آية');
  expect(late().props.accessibilityState).toMatchObject({ checked: false });
});
