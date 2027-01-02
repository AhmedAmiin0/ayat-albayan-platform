import { ScrollView } from 'react-native';
import { fireEvent, screen } from 'expo-router/testing-library';
import { ApiError, t } from '@ab/mobile-kit';
import { mockCall } from '@ab/testing/mock-call';
import * as a11y from '@/core/lib/a11y-focus';
import { formResponse } from '@/teacher/report/testing/fixtures';
import { fillShown, openForm, serveForm } from './group-app.testing';

const mockApi = mockCall();
jest.mock('@ab/mobile-kit/lib/http/api', () => ({
  ...jest.requireActual('@ab/mobile-kit/lib/http/api'),
  call: (request: unknown) => mockApi.call(request),
}));

const focus = jest.spyOn(a11y, 'focusNode').mockReturnValue(true);
const scrollTo = jest.spyOn(ScrollView.prototype, 'scrollTo').mockImplementation(() => undefined);
const reads = () => mockApi.reads().filter((r) => r.path === '/lessons/l-1/report-form');

beforeEach(() => {
  mockApi.reset();
  for (const spy of [focus, scrollTo]) spy.mockClear();
});

async function sendIt() {
  await fillShown();
  await fireEvent.press(screen.getByText(t.reports.submit));
}

test('one student: after the send the page and the reader’s focus stay at the confirmation', async () => {
  serveForm(mockApi, formResponse());
  await openForm(undefined, t.reports.homework);
  await sendIt();
  expect(await screen.findByText(t.reports.edit)).toBeTruthy();
  expect(focus).not.toHaveBeenCalled();
  expect(scrollTo).not.toHaveBeenCalled();
});

test('one student: a refused send reads nothing again, as before', async () => {
  serveForm(mockApi, formResponse());
  await openForm(undefined, t.reports.homework);
  mockApi.onWrite(() => Promise.reject(new ApiError(409, { code: 'version_conflict' })));
  await sendIt();
  expect(await screen.findByText(t.reports.error.version_conflict)).toBeTruthy();
  expect(reads()).toHaveLength(1);
});
